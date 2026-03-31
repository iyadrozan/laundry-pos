import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  createMidtransCoreApiClient,
  getOrderNumberFromMidtransOrderId,
  mapMidtransPaymentRecordStatus,
  mapMidtransTransactionStatus,
} from "@/lib/midtrans";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Payment } from "@/types";

const syncPaymentSchema = z
  .object({
    orderNumber: z.string().min(1, "Order number wajib diisi").optional(),
    midtransOrderId: z.string().min(1, "Midtrans order id wajib diisi").optional(),
    statusOverride: z.enum(["failed", "expired"]).optional(),
  })
  .refine((value) => Boolean(value.orderNumber || value.midtransOrderId), {
    message: "Order number atau Midtrans order id wajib diisi",
    path: ["orderNumber"],
  });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = syncPaymentSchema.safeParse(body);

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
    if (parsed.data.statusOverride) {
      const { data: order, error } = await supabase
        .from("orders")
        .select("id")
        .eq("order_number", parsed.data.orderNumber!)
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

      const { data: existingPayment } = await supabase
        .from("payments")
        .select("id, status, midtrans_snap_token, raw_response")
        .eq("order_id", order.id)
        .maybeSingle();

      if (existingPayment?.id && existingPayment.status !== "success") {
        await supabase
          .from("payments")
          .update({
            status: parsed.data.statusOverride,
            raw_response: {
              ...(existingPayment.raw_response ?? {}),
              client_status_override: parsed.data.statusOverride,
            },
          })
          .eq("id", existingPayment.id);
      }

      revalidatePath("/track-order");
      revalidatePath("/orders");
      revalidatePath("/dashboard");

      return Response.json({
        success: true,
        data: {
          paymentStatus: "unpaid",
          transactionStatus: parsed.data.statusOverride,
        },
      });
    }

    const lookupTransactionId =
      parsed.data.midtransOrderId ?? parsed.data.orderNumber!;
    const coreApi = createMidtransCoreApiClient();
    const transaction = await coreApi.transaction.status(lookupTransactionId);
    const orderNumber = getOrderNumberFromMidtransOrderId(
      transaction.order_id ?? lookupTransactionId,
    );

    const { data: order, error } = await supabase
      .from("orders")
      .select("id, payment_status")
      .eq("order_number", orderNumber)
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

    const nextPaymentStatus = mapMidtransTransactionStatus(
      transaction.transaction_status,
      transaction.fraud_status,
    );
    const paymentRecordStatus = mapMidtransPaymentRecordStatus(
      transaction.transaction_status,
      transaction.fraud_status,
    );

    const resolvedOrderPaymentStatus =
      order.payment_status === "paid" ? "paid" : nextPaymentStatus;

    await supabase
      .from("orders")
      .update({
        payment_status: resolvedOrderPaymentStatus,
        payment_method: "midtrans",
      })
      .eq("id", order.id);

    const { data: existingPayment } = await supabase
      .from("payments")
      .select("id, midtrans_snap_token, status, paid_at")
      .eq("order_id", order.id)
      .maybeSingle();

    const resolvedPaymentRecordStatus =
      existingPayment?.status === "success" ? "success" : paymentRecordStatus;
    const paymentPayload = {
      order_id: order.id,
      amount: Number(transaction.gross_amount),
      payment_method: transaction.payment_type ?? "midtrans",
      midtrans_transaction_id: transaction.transaction_id ?? null,
      midtrans_snap_token: null,
      status: resolvedPaymentRecordStatus,
      paid_at:
        existingPayment?.status === "success"
          ? existingPayment.paid_at
          : resolvedPaymentRecordStatus === "success"
            ? new Date().toISOString()
            : null,
      raw_response: transaction,
    } satisfies Omit<Payment, "id" | "created_at">;

    if (existingPayment?.id) {
      await supabase
        .from("payments")
        .update({
          ...paymentPayload,
          midtrans_snap_token: existingPayment.midtrans_snap_token,
        })
        .eq("id", existingPayment.id);
    } else {
      await supabase.from("payments").insert(paymentPayload);
    }

    revalidatePath("/track-order");
    revalidatePath("/orders");
    revalidatePath("/dashboard");

    return Response.json({
      success: true,
      data: {
        paymentStatus: nextPaymentStatus,
        transactionStatus: transaction.transaction_status,
      },
    });
  } catch (error) {
    console.error("Error syncing Midtrans payment:", error);

    return Response.json(
      {
        success: false,
        error: "Gagal sinkronisasi status pembayaran",
      },
      { status: 500 },
    );
  }
}
