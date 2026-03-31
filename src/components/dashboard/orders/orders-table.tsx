"use client";

import { useState } from "react";

import { type OrderListItem } from "@/app/(dashboard)/orders/actions";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatRupiah } from "@/lib/utils";

import { OrderDetailSheet } from "./order-detail-sheet";

function statusBadgeVariant(status: OrderListItem["status"]) {
  if (status === "cancelled") return "destructive";
  if (status === "ready" || status === "picked_up") return "default";
  if (status === "processing") return "secondary";
  return "outline";
}

function paymentBadgeVariant(paymentStatus: OrderListItem["payment_status"]) {
  return paymentStatus === "paid" ? "default" : "outline";
}

export function OrdersTable({ orders }: { orders: OrderListItem[] }) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  if (!orders.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <p className="text-base font-medium text-foreground">
          Belum ada order yang cocok dengan filter ini
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Coba ubah filter atau buat order baru dari halaman POS.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {orders.map((order) => (
          <button
            key={order.id}
            type="button"
            className="w-full rounded-[1.5rem] border border-border/70 bg-card p-4 text-left shadow-sm"
            onClick={() => setSelectedOrderId(order.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">{order.order_number}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {order.customer?.name ?? "Customer umum"}
                </p>
              </div>
              <p className="font-medium text-foreground">{formatRupiah(order.total)}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant={statusBadgeVariant(order.status)}>
                {order.status.replaceAll("_", " ")}
              </Badge>
              <Badge variant={paymentBadgeVariant(order.payment_status)}>
                {order.payment_status}
              </Badge>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{order.order_items.length} item</span>
              <span>{formatDateTime(order.created_at)}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order Number</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Pembayaran</TableHead>
              <TableHead>Tanggal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow
                key={order.id}
                className="cursor-pointer"
                onClick={() => setSelectedOrderId(order.id)}
              >
                <TableCell className="font-medium">{order.order_number}</TableCell>
                <TableCell>{order.customer?.name ?? "-"}</TableCell>
                <TableCell>{order.order_items.length}</TableCell>
                <TableCell>{formatRupiah(order.total)}</TableCell>
                <TableCell>
                  <Badge variant={statusBadgeVariant(order.status)}>
                    {order.status.replaceAll("_", " ")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={paymentBadgeVariant(order.payment_status)}>
                    {order.payment_status}
                  </Badge>
                </TableCell>
                <TableCell>{formatDateTime(order.created_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <OrderDetailSheet
        orderId={selectedOrderId}
        open={!!selectedOrderId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrderId(null);
          }
        }}
      />
    </>
  );
}
