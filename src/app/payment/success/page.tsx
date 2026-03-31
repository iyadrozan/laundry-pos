import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock3, Home, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Payment Status | Laundry POS",
  description: "Status pembayaran order laundry Anda.",
};

type PaymentSuccessPageProps = {
  searchParams: Promise<{
    order?: string;
    phone?: string;
    status?: string;
  }>;
};

export default async function PaymentSuccessPage({
  searchParams,
}: PaymentSuccessPageProps) {
  const { order, phone, status } = await searchParams;
  const paymentState =
    status === "success" || status === "pending" || status === "failed"
      ? status
      : "success";
  const isPending = paymentState === "pending";
  const isFailed = paymentState === "failed";

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,_#eff6ff_0%,_#ffffff_28%,_#f8fbff_100%)] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Card className="border-sky-100 bg-white/95 shadow-xl shadow-sky-100/70">
          <CardContent className="px-6 py-12 text-center sm:px-10">
            <div
              className={`mx-auto flex size-16 items-center justify-center rounded-full ${
                isFailed
                  ? "bg-red-100 text-red-700"
                  : isPending
                    ? "bg-amber-100 text-amber-700"
                    : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {isFailed ? (
                <AlertTriangle className="size-8" />
              ) : isPending ? (
                <Clock3 className="size-8" />
              ) : (
                <CheckCircle2 className="size-8" />
              )}
            </div>

            <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">
              {isFailed
                ? "Pembayaran dibatalkan atau gagal"
                : isPending
                  ? "Pembayaran sedang menunggu"
                  : "Pembayaran berhasil"}
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
              {isFailed
                ? "Transaksi belum berhasil diselesaikan di Midtrans. Anda bisa kembali ke halaman tracking untuk mencoba metode pembayaran lain."
                : isPending
                ? "Order Anda sudah tercatat. Status pembayaran akan diperbarui otomatis setelah Midtrans mengonfirmasi transaksi."
                : "Pembayaran sudah kami terima. Anda bisa langsung memantau progres laundry dari halaman tracking."}
            </p>

            {order ? (
              <div className="mt-8 rounded-3xl border border-sky-100 bg-sky-50 p-6">
                <p className="text-sm text-slate-500">Nomor Order</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-sky-700">
                  {order}
                </p>
              </div>
            ) : null}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {phone ? (
                <Button
                  render={<Link href={`/track-order?phone=${encodeURIComponent(phone)}`} />}
                  className="bg-sky-600 text-white hover:bg-sky-700"
                >
                  <ReceiptText className="size-4" />
                  Lihat Tracking
                </Button>
              ) : null}
              <Button render={<Link href="/" />} variant="outline" className="border-sky-200">
                <Home className="size-4" />
                Kembali ke Beranda
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
