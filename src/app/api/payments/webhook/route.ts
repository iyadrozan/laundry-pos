import { revalidatePath } from "next/cache";

import {
  getOrderNumberFromMidtransOrderId,
  mapMidtransPaymentRecordStatus,
  mapMidtransTransactionStatus,
  verifyMidtransSignature,
} from "@/lib/midtrans";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Payment } from "@/types";

type MidtransWebhookPayload = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as MidtransWebhookPayload;

    if (
      !payload.order_id ||
      !payload.status_code ||
      !payload.gross_amount ||
      !payload.signature_key ||
      !payload.transaction_status
    ) {
      return Response.json(
        {
          success: false,
          error: "Payload webhook tidak lengkap",
        },
        { status: 400 },
      );
    }

    if (!verifyMidtransSignature(payload)) {
      return Response.json(
        {
          success: false,
          error: "Signature Midtrans tidak valid",
        },
        { status: 401 },
      );
    }

    const supabase = createAdminClient();
    const { data: order, error } = await supabase
      .from("orders")
      .select("id, payment_status, payment_method")
      .eq("order_number", getOrderNumberFromMidtransOrderId(payload.order_id))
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
      payload.transaction_status,
      payload.fraud_status,
    );

    const resolvedOrderPaymentStatus =
      order.payment_status === "paid" ? "paid" : nextPaymentStatus;

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        payment_status: resolvedOrderPaymentStatus,
        payment_method: "midtrans",
      })
      .eq("id", order.id);

    if (updateError) {
      throw updateError;
    }

    const paymentRecordStatus = mapMidtransPaymentRecordStatus(
      payload.transaction_status,
      payload.fraud_status,
    );
    const paymentPayload = {
      order_id: order.id,
      amount: Number(payload.gross_amount),
      payment_method: payload.payment_type ?? "midtrans",
      midtrans_transaction_id: payload.transaction_id ?? null,
      midtrans_snap_token: null,
      status: paymentRecordStatus,
      paid_at: paymentRecordStatus === "success" ? new Date().toISOString() : null,
      raw_response: payload,
    } satisfies Omit<Payment, "id" | "created_at">;

    const { data: existingPayment } = await supabase
      .from("payments")
      .select("id, midtrans_snap_token, status, paid_at")
      .eq("order_id", order.id)
      .maybeSingle();

    const resolvedPaymentRecordStatus =
      existingPayment?.status === "success" ? "success" : paymentRecordStatus;

    if (existingPayment?.id) {
      await supabase
        .from("payments")
        .update({
          ...paymentPayload,
          status: resolvedPaymentRecordStatus,
          paid_at:
            existingPayment.status === "success"
              ? existingPayment.paid_at
              : resolvedPaymentRecordStatus === "success"
                ? new Date().toISOString()
                : null,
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
    });
  } catch (error) {
    console.error("Error handling Midtrans webhook:", error);

    return Response.json(
      {
        success: false,
        error: "Gagal memproses webhook Midtrans",
      },
      { status: 500 },
    );
  }
}
