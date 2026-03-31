import { z } from "zod";

import {
  createMidtransCoreApiClient,
  createMidtransOrderId,
  createMidtransSnapClient,
} from "@/lib/midtrans";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Payment } from "@/types";

const createSnapSchema = z.object({
  orderId: z.string().uuid("Order tidak valid"),
  forceNewTransaction: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createSnapSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message ?? "Payload tidak valid",
        },
        { status: 400 },
      );
    }

    const supabase = createAdminClient();
    const { data: order, error } = await supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        total,
        subtotal,
        discount,
        payment_status,
        payment_method,
        customer:customers (
          name,
          phone,
          email,
          address
        ),
        order_items (
          service_name,
          quantity,
          price_per_unit,
          subtotal
        )
      `,
      )
      .eq("id", parsed.data.orderId)
      .single();

    if (error || !order) {
      return Response.json(
        {
          success: false,
          error: "Order tidak ditemukan",
        },
        { status: 404 },
      );
    }

    if (order.payment_status === "paid") {
      return Response.json(
        {
          success: false,
          error: "Order ini sudah dibayar",
        },
        { status: 400 },
      );
    }

    const customer = Array.isArray(order.customer)
      ? (order.customer[0] ?? null)
      : order.customer;
    const shouldForceNewTransaction = parsed.data.forceNewTransaction === true;
    const { data: existingPayment } = await supabase
      .from("payments")
      .select("id, midtrans_snap_token, midtrans_transaction_id, status, raw_response")
      .eq("order_id", order.id)
      .maybeSingle();

    if (
      !shouldForceNewTransaction &&
      existingPayment?.status === "pending" &&
      existingPayment.midtrans_snap_token
    ) {
      return Response.json({
        success: true,
        data: {
          token: existingPayment.midtrans_snap_token,
          redirectUrl: null,
          orderNumber: order.order_number,
          phone: customer?.phone ?? "",
        },
      });
    }

    const snap = createMidtransSnapClient();
    const coreApi = createMidtransCoreApiClient();
    const previousMidtransOrderId =
      existingPayment?.raw_response &&
      typeof existingPayment.raw_response === "object" &&
      "order_id" in existingPayment.raw_response &&
      typeof existingPayment.raw_response.order_id === "string"
        ? existingPayment.raw_response.order_id
        : null;

    if (shouldForceNewTransaction && existingPayment?.status === "pending" && previousMidtransOrderId) {
      try {
        await coreApi.transaction.cancel(previousMidtransOrderId);
      } catch (cancelError) {
        console.warn("Unable to cancel previous Midtrans transaction:", cancelError);
      }
    }

    const midtransOrderId = createMidtransOrderId(order.order_number);
    const itemDetails = (order.order_items ?? []).map((item, index) => ({
      id: `item-${index + 1}`,
      name: item.service_name,
      price: item.price_per_unit,
      quantity: item.quantity,
    }));

    if ((order.discount ?? 0) > 0) {
      itemDetails.push({
        id: "discount",
        name: "Diskon",
        price: -Math.abs(order.discount ?? 0),
        quantity: 1,
      });
    }

    const transaction = await snap.createTransaction({
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: order.total,
      },
      customer_details: customer
        ? {
            first_name: customer.name,
            email: customer.email || undefined,
            phone: customer.phone,
            billing_address: customer.address
              ? {
                  address: customer.address,
                }
              : undefined,
          }
        : undefined,
      item_details: itemDetails,
      enabled_payments: ["gopay", "bank_transfer", "qris", "echannel"],
    });

    await supabase
      .from("orders")
      .update({
        payment_method: "midtrans",
      })
      .eq("id", order.id);

    const paymentPayload = {
      order_id: order.id,
      amount: order.total,
      payment_method: "midtrans",
      midtrans_transaction_id: null,
      midtrans_snap_token: transaction.token,
      status: "pending",
      paid_at: null,
      raw_response: {
        ...transaction,
        order_id: midtransOrderId,
      },
    } satisfies Omit<Payment, "id" | "created_at">;

    if (existingPayment?.id) {
      await supabase
        .from("payments")
        .update(paymentPayload)
        .eq("id", existingPayment.id);
    } else {
      await supabase.from("payments").insert(paymentPayload);
    }

    return Response.json({
      success: true,
      data: {
        token: transaction.token,
        redirectUrl: transaction.redirect_url,
        orderNumber: order.order_number,
        phone: customer?.phone ?? "",
      },
    });
  } catch (error) {
    console.error("Error creating snap token:", error);

    return Response.json(
      {
        success: false,
        error: "Gagal membuat Snap token",
      },
      { status: 500 },
    );
  }
}
