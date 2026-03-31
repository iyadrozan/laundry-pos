"use client";

import { CreditCard, Loader2, RefreshCcw } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

async function syncMidtransPaymentStatus(payload: {
  orderNumber: string;
  midtransOrderId?: string;
  statusOverride?: "failed" | "expired";
}) {
  await fetch("/api/payments/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

type RetryPaymentButtonProps = {
  orderId: string;
  orderNumber: string;
  phone: string;
  mode?: "resume" | "change-method";
  disabled?: boolean;
};

export function RetryPaymentButton({
  orderId,
  orderNumber,
  phone,
  mode = "resume",
  disabled = false,
}: RetryPaymentButtonProps) {
  const [isPending, startTransition] = useTransition();
  const isChangeMethod = mode === "change-method";

  const handleClick = () => {
    startTransition(async () => {
      const response = await fetch("/api/payments/snap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          forceNewTransaction: isChangeMethod,
        }),
      });

      const result = (await response.json()) as
        | {
            success: true;
            data: {
              token: string;
            };
          }
        | {
            success: false;
            error: string;
          };

      if (!response.ok || !result.success) {
        toast.error(result.success ? "Gagal membuka pembayaran" : result.error);
        return;
      }

      if (!window.snap) {
        toast.error("Midtrans Snap belum siap. Muat ulang halaman lalu coba lagi.");
        return;
      }

      window.snap.pay(result.data.token, {
        onSuccess: async (snapPayload) => {
          await syncMidtransPaymentStatus({
            orderNumber,
            midtransOrderId: snapPayload.order_id,
          });
          window.location.assign(
            `/payment/success?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}&status=success`,
          );
        },
        onPending: async (snapPayload) => {
          await syncMidtransPaymentStatus({
            orderNumber,
            midtransOrderId: snapPayload.order_id,
          });
          window.location.assign(
            `/payment/success?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}&status=pending`,
          );
        },
        onError: async (snapPayload) => {
          await syncMidtransPaymentStatus({
            orderNumber,
            midtransOrderId: snapPayload.order_id,
          });
          window.location.assign(
            `/payment/success?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}&status=failed`,
          );
        },
        onClose: () => {
          void syncMidtransPaymentStatus({
            orderNumber,
            statusOverride: "failed",
          }).finally(() => {
            window.location.assign(
              `/payment/success?order=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}&status=failed`,
            );
          });
        },
      });
    });
  };

  return (
    <Button
      type="button"
      variant={isChangeMethod ? "outline" : "default"}
      className={
        isChangeMethod
          ? "border-amber-300 bg-white text-amber-900 hover:bg-amber-50 hover:text-amber-950"
          : "bg-sky-600 text-white hover:bg-sky-700"
      }
      disabled={disabled || isPending}
      onClick={handleClick}
    >
      {isPending ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          {isChangeMethod ? "Menyiapkan metode baru..." : "Membuka pembayaran..."}
        </>
      ) : (
        <>
          {isChangeMethod ? (
            <RefreshCcw className="size-4" />
          ) : (
            <CreditCard className="size-4" />
          )}
          {isChangeMethod ? "Ubah Metode Pembayaran" : "Lanjutkan Pembayaran"}
        </>
      )}
    </Button>
  );
}
