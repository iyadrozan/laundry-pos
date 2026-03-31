"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader2, Phone, ShoppingBag, UserRound } from "lucide-react";
import { toast } from "sonner";

import { getCustomer, type CustomerWithOrders } from "@/actions/customers";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { formatDateTime, formatPhone, formatRupiah } from "@/lib/utils";

interface CustomerDetailSheetProps {
  customerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatStatus(value: string) {
  return value.replaceAll("_", " ");
}

export function CustomerDetailSheet({
  customerId,
  open,
  onOpenChange,
}: CustomerDetailSheetProps) {
  const [isPending, startTransition] = useTransition();
  const [customer, setCustomer] = useState<CustomerWithOrders | null>(null);

  useEffect(() => {
    if (!open || !customerId) {
      return;
    }

    startTransition(async () => {
      const result = await getCustomer(customerId);

      if (!result.success) {
        toast.error(result.error);
        onOpenChange(false);
        return;
      }

      if (result.data) {
        setCustomer(result.data);
      }
    });
  }, [customerId, onOpenChange, open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full max-w-xl overflow-y-auto border-l border-border/70 bg-background"
      >
        <SheetHeader>
          <SheetTitle>Detail Customer</SheetTitle>
          <SheetDescription>
            Profil customer dan riwayat order terbaru.
          </SheetDescription>
        </SheetHeader>

        {isPending ? (
          <div className="flex h-full items-center justify-center py-12">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : customer ? (
          <div className="space-y-6 px-4 pb-6">
            <div className="rounded-[1.6rem] border border-border/70 bg-muted/40 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <UserRound className="size-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold">{customer.name}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="size-4" />
                    <span>{formatPhone(customer.phone)}</span>
                  </div>
                  {customer.email ? (
                    <p className="text-sm text-muted-foreground">
                      {customer.email}
                    </p>
                  ) : null}
                </div>
                <Badge variant="outline">
                  {customer.orders?.length ?? 0} order
                </Badge>
              </div>

              {customer.address ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  {customer.address}
                </p>
              ) : null}

              {customer.notes ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Catatan: {customer.notes}
                </p>
              ) : null}
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="size-4 text-muted-foreground" />
                <h4 className="font-medium">Order History</h4>
              </div>

              {customer.orders?.length ? (
                <div className="space-y-3">
                  {customer.orders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-[1.3rem] border border-border/70 bg-background p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{order.order_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(order.created_at)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary">
                            {formatStatus(order.status)}
                          </Badge>
                          <Badge variant="outline">
                            {formatStatus(order.payment_status)}
                          </Badge>
                        </div>
                      </div>
                      <p className="mt-3 text-sm font-medium">
                        {formatRupiah(order.total)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                  Customer ini belum punya riwayat order.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Data customer belum tersedia.
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
