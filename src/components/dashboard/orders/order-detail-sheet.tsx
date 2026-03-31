"use client";

import { useEffect, useState, useTransition } from "react";
import {
  AlertTriangle,
  Loader2,
  Phone,
  ReceiptText,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import {
  getOrder,
  updateOrderPaymentStatus,
  updateOrderStatus,
  type OrderDetail,
} from "@/app/(dashboard)/orders/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { cn, formatDateTime, formatPhone, formatRupiah } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types";

type OrderDetailSheetProps = {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const timelineSteps: { key: OrderStatus; label: string }[] = [
  { key: "pending", label: "Order Masuk" },
  { key: "processing", label: "Mulai Diproses" },
  { key: "ready", label: "Selesai" },
  { key: "picked_up", label: "Sudah Diambil" },
];

const nextActionByStatus: Partial<
  Record<OrderStatus, { label: string; status: OrderStatus }>
> = {
  pending: { label: "Mulai Proses", status: "processing" },
  processing: { label: "Selesai", status: "ready" },
  ready: { label: "Sudah Diambil", status: "picked_up" },
};

function statusBadgeVariant(status: OrderStatus) {
  if (status === "cancelled") return "destructive";
  if (status === "ready" || status === "picked_up") return "default";
  if (status === "processing") return "secondary";
  return "outline";
}

function paymentBadgeVariant(paymentStatus: PaymentStatus) {
  return paymentStatus === "paid" ? "default" : "outline";
}

export function OrderDetailSheet({
  orderId,
  open,
  onOpenChange,
}: OrderDetailSheetProps) {
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isMutating, startMutating] = useTransition();
  const [activeAction, setActiveAction] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !orderId) {
      return;
    }

    startTransition(async () => {
      const result = await getOrder(orderId);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      setDetail(result.data);
    });
  }, [open, orderId]);
  function handleUpdateStatus(status: OrderStatus) {
    if (!detail) return;

    if (status === "cancelled") {
      const confirmed = window.confirm(
        "Batalkan order ini? Statistik customer akan dikembalikan.",
      );

      if (!confirmed) {
        return;
      }
    }

    setActiveAction(`status:${status}`);
    startMutating(async () => {
      const result = await updateOrderStatus(detail.id, status);

      if (!result.success) {
        toast.error(result.error);
        setActiveAction(null);
        return;
      }

      toast.success("Status order berhasil diperbarui");
      setDetail((currentDetail) => {
        if (!currentDetail) {
          return currentDetail;
        }

        const now = new Date().toISOString();

        return {
          ...currentDetail,
          status,
          completed_at:
            status === "ready"
              ? currentDetail.completed_at ?? now
              : status === "processing"
                ? null
                : currentDetail.completed_at,
          picked_up_at:
            status === "picked_up"
              ? currentDetail.picked_up_at ?? now
              : status === "processing"
                ? null
                : currentDetail.picked_up_at,
        };
      });
      setActiveAction(null);
    });
  }

  function handleUpdatePaymentStatus(paymentStatus: PaymentStatus) {
    if (!detail) return;

    setActiveAction(`payment:${paymentStatus}`);
    startMutating(async () => {
      const result = await updateOrderPaymentStatus(detail.id, paymentStatus);

      if (!result.success) {
        toast.error(result.error);
        setActiveAction(null);
        return;
      }

      toast.success("Status pembayaran berhasil diperbarui");
      setDetail((currentDetail) =>
        currentDetail
          ? {
              ...currentDetail,
              payment_status: paymentStatus,
            }
          : currentDetail,
      );
      setActiveAction(null);
    });
  }

  const isTerminal =
    detail?.status === "picked_up" || detail?.status === "cancelled";
  const nextAction = detail ? nextActionByStatus[detail.status] : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full max-w-xl overflow-y-auto border-l border-border/70 bg-background"
      >
        <SheetHeader>
          <SheetTitle>Detail Order</SheetTitle>
          <SheetDescription>
            Pantau proses laundry dan update status order dari panel ini.
          </SheetDescription>
        </SheetHeader>

        {isPending || !detail ? (
          <div className="flex h-full items-center justify-center py-16">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6 px-4 pb-6">
            <div className="rounded-[1.6rem] border border-border/70 bg-muted/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{detail.order_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDateTime(detail.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={statusBadgeVariant(detail.status)}>
                    {detail.status.replaceAll("_", " ")}
                  </Badge>
                  <Badge variant={paymentBadgeVariant(detail.payment_status)}>
                    {detail.payment_status}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="rounded-[1.6rem] border border-border/70 bg-card p-4">
              <div className="flex items-center gap-2">
                <UserRound className="size-4 text-muted-foreground" />
                <h3 className="font-medium">Info Customer</h3>
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <p className="font-medium">{detail.customer?.name ?? "-"}</p>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="size-4" />
                  <span>
                    {detail.customer?.phone
                      ? formatPhone(detail.customer.phone)
                      : "-"}
                  </span>
                </div>
                {detail.customer?.address ? (
                  <p className="text-muted-foreground">{detail.customer.address}</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-[1.6rem] border border-border/70 bg-card p-4">
              <div className="flex items-center gap-2">
                <ReceiptText className="size-4 text-muted-foreground" />
                <h3 className="font-medium">List Items</h3>
              </div>
              <div className="mt-4 space-y-3">
                {detail.order_items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[1.2rem] border border-border/70 bg-muted/20 p-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium">{item.service_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} x {formatRupiah(item.price_per_unit)}
                        </p>
                        {item.notes ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {item.notes}
                          </p>
                        ) : null}
                      </div>
                      <p className="font-medium">{formatRupiah(item.subtotal)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatRupiah(detail.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Diskon</span>
                  <span>- {formatRupiah(detail.discount)}</span>
                </div>
                <div className="flex items-center justify-between font-medium">
                  <span>Total</span>
                  <span>{formatRupiah(detail.total)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-[1.6rem] border border-border/70 bg-card p-4">
              <h3 className="font-medium">Timeline Status</h3>
              <div className="mt-4 space-y-4">
                {timelineSteps.map((step, index) => {
                  const isActive =
                    detail.status === "cancelled"
                      ? step.key === "pending"
                      : timelineSteps.findIndex((item) => item.key === detail.status) >=
                        index;
                  const isCurrent = detail.status === step.key;

                  return (
                    <div key={step.key} className="flex items-start gap-3">
                      <div
                        className={cn(
                          "mt-0.5 size-3 rounded-full border shadow-sm",
                          isActive
                            ? "border-primary bg-primary"
                            : "border-border bg-background",
                        )}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{step.label}</p>
                          {isCurrent ? (
                            <Badge variant="outline">Saat ini</Badge>
                          ) : null}
                        </div>
                        {step.key === "ready" && detail.completed_at ? (
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(detail.completed_at)}
                          </p>
                        ) : null}
                        {step.key === "picked_up" && detail.picked_up_at ? (
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(detail.picked_up_at)}
                          </p>
                        ) : null}
                        {step.key === "pending" ? (
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(detail.created_at)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                {detail.status === "cancelled" ? (
                  <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                    Order ini telah dibatalkan.
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-3 rounded-[1.6rem] border border-border/70 bg-card p-4">
              <h3 className="font-medium">Aksi Cepat</h3>
              {isTerminal ? (
                <div className="rounded-xl border border-border/70 bg-muted/30 p-3 text-sm text-muted-foreground">
                  Order terminal tidak bisa diupdate lagi.
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {nextAction ? (
                    <Button
                      type="button"
                      disabled={isMutating}
                      onClick={() => handleUpdateStatus(nextAction.status)}
                    >
                      {activeAction === `status:${nextAction.status}` ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Memproses...
                        </>
                      ) : (
                        nextAction.label
                      )}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isMutating}
                    onClick={() => handleUpdateStatus("cancelled")}
                  >
                    {activeAction === "status:cancelled" ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Membatalkan...
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="size-4" />
                        Batalkan
                      </>
                    )}
                  </Button>
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isMutating || detail.payment_status === "paid" || isTerminal}
                  onClick={() => handleUpdatePaymentStatus("paid")}
                >
                  {activeAction === "payment:paid" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Mengubah...
                    </>
                  ) : (
                    "Tandai Lunas"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    isMutating || detail.payment_status === "unpaid" || isTerminal
                  }
                  onClick={() => handleUpdatePaymentStatus("unpaid")}
                >
                  {activeAction === "payment:unpaid" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Mengubah...
                    </>
                  ) : (
                    "Tandai Belum Bayar"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
