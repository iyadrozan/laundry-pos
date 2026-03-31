import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import {
  BellRing,
  ChevronLeft,
  Clock3,
  PackageCheck,
  PackageOpen,
  ScanSearch,
  Sparkles,
  Truck,
} from "lucide-react";

import { getCustomerByPhone } from "@/actions/customers";
import { RetryPaymentButton } from "@/components/order/retry-payment-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { getMidtransSnapScriptUrl, midtransClientKey } from "@/lib/midtrans";
import {
  formatDateTime,
  formatPhone,
  formatRupiah,
  getStatusColor,
  getStatusLabel,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Track Order | Laundry POS",
  description: "Lacak status order laundry berdasarkan nomor HP",
};

type TrackOrderPageProps = {
  searchParams: Promise<{
    phone?: string;
  }>;
};

const timelineSteps = [
  { key: "pending", label: "Order Masuk", icon: ScanSearch },
  { key: "processing", label: "Diproses", icon: Clock3 },
  { key: "ready", label: "Siap Diambil", icon: PackageCheck },
  { key: "picked_up", label: "Sudah Diambil", icon: Truck },
] as const;

export default async function TrackOrderPage({
  searchParams,
}: TrackOrderPageProps) {
  const { phone } = await searchParams;
  const result = phone ? await getCustomerByPhone(phone) : null;
  const customerData = result && result.success ? result.data : null;
  const customerError = result && !result.success ? result.error : null;
  const readyOrders =
    customerData?.orders?.filter((order) => order.status === "ready") ?? [];

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <Script
        src={getMidtransSnapScriptUrl()}
        data-client-key={midtransClientKey}
        strategy="afterInteractive"
      />

      <div className="mx-auto max-w-5xl space-y-6">
        <section className="rounded-[2rem] border border-white/80 bg-white/88 p-5 shadow-sm shadow-sky-100/60 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <Badge className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-700">
                <Sparkles className="mr-1 size-3.5" />
                Tracking Customer
              </Badge>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                Cek progres laundry hanya dengan nomor HP
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                Masukkan nomor HP yang dipakai saat order. Semua order aktif dan
                riwayat terbaru akan langsung ditampilkan di satu halaman.
              </p>
            </div>

            <Button
              render={<Link href="/" />}
              variant="outline"
              className="h-10 rounded-2xl bg-background"
            >
              <ChevronLeft className="size-4" />
              Kembali
            </Button>
          </div>
        </section>

        <Card className="overflow-hidden border-white/80 bg-white/92 shadow-sm shadow-sky-100/50">
          <CardHeader className="pb-3">
            <CardTitle>Cari Berdasarkan Nomor HP</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-3 sm:flex-row" method="GET">
              <Input
                name="phone"
                placeholder="Contoh: 081234567890"
                defaultValue={phone ?? ""}
                className="h-11 rounded-2xl"
              />
              <Button type="submit" className="h-11 rounded-2xl px-5">
                Track Order
              </Button>
            </form>
          </CardContent>
        </Card>

        {phone ? (
          !customerData ? (
            <div className="rounded-[1.8rem] border border-red-200 bg-red-50 p-4 text-red-600">
              {customerError ?? "Data tidak ditemukan"}
            </div>
          ) : (
            <div className="space-y-5">
              {readyOrders.length ? (
                <div className="rounded-[1.8rem] border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
                  <div className="flex items-start gap-3">
                    <BellRing className="mt-0.5 size-5" />
                    <div>
                      <p className="font-medium">Laundry siap diambil</p>
                      <p className="mt-1 text-sm leading-6">
                        Ada {readyOrders.length} order yang statusnya sudah siap.
                        Silakan datang ke outlet untuk pengambilan.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                <Card className="overflow-hidden border-white/80 bg-white/92">
                  <CardHeader>
                    <CardTitle>{customerData.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-muted-foreground">
                    <div className="rounded-[1.4rem] bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                        Nomor HP
                      </p>
                      <p className="mt-2 text-base font-medium text-slate-950">
                        {formatPhone(customerData.phone)}
                      </p>
                    </div>
                    {customerData.email ? (
                      <div className="rounded-[1.4rem] bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                          Email
                        </p>
                        <p className="mt-2 text-base font-medium text-slate-950">
                          {customerData.email}
                        </p>
                      </div>
                    ) : null}
                    {customerData.address ? (
                      <div className="rounded-[1.4rem] bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                          Alamat
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-700">
                          {customerData.address}
                        </p>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                <Card className="overflow-hidden border-slate-900/80 bg-slate-950 text-white shadow-lg shadow-sky-100/20">
                  <CardHeader>
                    <CardTitle>Ringkasan Status</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-[1.4rem] bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Total Order
                      </p>
                      <p className="mt-2 text-3xl font-semibold">
                        {customerData.orders?.length ?? 0}
                      </p>
                    </div>
                    <div className="rounded-[1.4rem] bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Siap Diambil
                      </p>
                      <p className="mt-2 text-3xl font-semibold">{readyOrders.length}</p>
                    </div>
                    <div className="rounded-[1.4rem] bg-white/5 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Nomor Tracking
                      </p>
                      <p className="mt-2 text-base font-semibold text-sky-200">
                        {formatPhone(customerData.phone)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </section>

              <section className="space-y-4">
                {customerData.orders?.length ? (
                  customerData.orders.map((order) => (
                    <Card
                      key={order.id}
                      className="overflow-hidden border-white/80 bg-white/92 shadow-sm shadow-sky-100/40"
                    >
                      <CardContent className="space-y-6 p-5 sm:p-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-sm text-muted-foreground">Nomor order</p>
                            <p className="mt-1 text-lg font-semibold tracking-tight text-slate-950">
                              {order.order_number}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {formatDateTime(order.created_at)}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Badge className={getStatusColor(order.status)}>
                              {getStatusLabel(order.status)}
                            </Badge>
                            <Badge className={getStatusColor(order.payment_status)}>
                              {getStatusLabel(order.payment_status)}
                            </Badge>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="rounded-[1.4rem] bg-slate-50 p-4">
                            <p className="text-sm text-slate-500">Total</p>
                            <p className="mt-2 font-semibold text-slate-950">
                              {formatRupiah(order.total)}
                            </p>
                          </div>
                          <div className="rounded-[1.4rem] bg-slate-50 p-4">
                            <p className="text-sm text-slate-500">Estimasi Selesai</p>
                            <p className="mt-2 font-semibold text-slate-950">
                              {order.completed_at
                                ? formatDateTime(order.completed_at)
                                : "Masih diproses"}
                            </p>
                          </div>
                          <div className="rounded-[1.4rem] bg-slate-50 p-4">
                            <p className="text-sm text-slate-500">Metode Pembayaran</p>
                            <p className="mt-2 font-semibold text-slate-950">
                              {order.payment_method ?? "Belum dipilih"}
                            </p>
                          </div>
                        </div>

                        {order.payment_status === "unpaid" &&
                        order.status !== "cancelled" &&
                        order.status !== "picked_up" ? (
                          <div className="flex flex-col gap-3 rounded-[1.6rem] border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="font-medium text-amber-900">
                                Pembayaran belum selesai
                              </p>
                              <p className="mt-1 text-sm leading-6 text-amber-800">
                                Anda bisa melanjutkan pembayaran sebelumnya atau
                                mengganti metode pembayaran tanpa membuat order baru.
                              </p>
                            </div>
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <RetryPaymentButton
                                orderId={order.id}
                                orderNumber={order.order_number}
                                phone={customerData.phone}
                                mode="resume"
                              />
                              <RetryPaymentButton
                                orderId={order.id}
                                orderNumber={order.order_number}
                                phone={customerData.phone}
                                mode="change-method"
                              />
                            </div>
                          </div>
                        ) : null}

                        <div className="rounded-[1.8rem] border border-slate-200 bg-slate-50 p-4">
                          {order.status === "cancelled" ? (
                            <div className="flex items-start gap-3">
                              <PackageOpen className="mt-0.5 size-5 text-red-500" />
                              <div>
                                <p className="font-medium text-slate-950">
                                  Order dibatalkan
                                </p>
                                <p className="mt-1 text-sm leading-6 text-slate-600">
                                  Laundry ini tidak dilanjutkan. Silakan hubungi outlet
                                  jika butuh bantuan lebih lanjut.
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                              {timelineSteps.map((step) => {
                                const active =
                                  step.key === "pending"
                                    ? true
                                    : step.key === "processing"
                                      ? ["processing", "ready", "picked_up"].includes(order.status)
                                      : step.key === "ready"
                                        ? ["ready", "picked_up"].includes(order.status)
                                        : order.status === "picked_up";
                                const done = active;
                                const time =
                                  step.key === "pending"
                                    ? order.created_at
                                    : step.key === "processing"
                                      ? ["processing", "ready", "picked_up"].includes(order.status)
                                        ? order.created_at
                                        : null
                                      : step.key === "ready"
                                        ? order.completed_at
                                        : order.picked_up_at;

                                return (
                                  <div
                                    key={step.key}
                                    className="flex gap-3 rounded-[1.3rem] bg-white p-3"
                                  >
                                    <div
                                      className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                                        done
                                          ? "bg-primary text-primary-foreground"
                                          : active
                                            ? "bg-sky-100 text-sky-700"
                                            : "bg-slate-100 text-slate-400"
                                      }`}
                                    >
                                      <step.icon className="size-4" />
                                    </div>
                                    <div>
                                      <p className="font-medium text-slate-950">
                                        {step.label}
                                      </p>
                                      <p className="mt-1 text-xs leading-5 text-slate-500">
                                        {time
                                          ? formatDateTime(time)
                                          : step.key === "ready"
                                            ? "Menunggu selesai diproses"
                                            : step.key === "picked_up"
                                              ? "Belum diambil"
                                              : "Menunggu update"}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-4">
                            <h3 className="font-medium text-slate-950">Detail Item</h3>
                            <span className="text-sm text-slate-500">
                              {order.order_items.length} item
                            </span>
                          </div>

                          <div className="mt-4 space-y-3">
                            {order.order_items.map((item, index) => (
                              <div key={`${order.id}-${item.service_name}-${index}`}>
                                <div className="flex items-start justify-between gap-4">
                                  <div>
                                    <p className="font-medium text-slate-950">
                                      {item.service_name}
                                    </p>
                                    <p className="mt-1 text-sm text-slate-500">
                                      {item.quantity} kg
                                    </p>
                                  </div>
                                  <p className="font-medium text-slate-950">
                                    {formatRupiah(item.subtotal)}
                                  </p>
                                </div>
                                {index < order.order_items.length - 1 ? (
                                  <Separator className="mt-3" />
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>

                        {order.notes ? (
                          <div className="rounded-[1.4rem] border border-slate-200 bg-white p-4">
                            <p className="text-sm text-slate-500">Catatan Order</p>
                            <p className="mt-2 text-sm leading-7 text-slate-700">
                              {order.notes}
                            </p>
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="rounded-[1.8rem] border border-dashed border-sky-200 bg-white/80 px-6 py-14 text-center text-muted-foreground">
                    Belum ada order yang terhubung dengan nomor ini.
                  </div>
                )}
              </section>
            </div>
          )
        ) : null}
      </div>
    </main>
  );
}
