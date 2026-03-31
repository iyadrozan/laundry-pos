import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { ChevronLeft, Clock3, ShieldCheck, Sparkles } from "lucide-react";

import { PublicOrderForm } from "@/components/order/public-order-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getMidtransSnapScriptUrl, midtransClientKey } from "@/lib/midtrans";
import { createClient } from "@/lib/supabase/server";
import type { Service } from "@/types";

export const metadata: Metadata = {
  title: "Order Laundry | Laundry POS",
  description: "Buat order laundry online dalam 3 langkah yang simpel.",
};

async function getServices() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) {
    return [] as Service[];
  }

  return (data ?? []) as Service[];
}

export default async function OrderPage() {
  const services = await getServices();

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <Script
        src={getMidtransSnapScriptUrl()}
        data-client-key={midtransClientKey}
        strategy="afterInteractive"
      />

      <div className="mx-auto max-w-7xl space-y-6">
        <div className="grid gap-4 rounded-[2rem] border border-white/80 bg-white/82 p-5 shadow-sm shadow-sky-100/60 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <Badge className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-700">
              <Sparkles className="mr-1 size-3.5" />
              Order Online
            </Badge>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Checkout laundry yang cepat dipakai dari ponsel
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              Flow dibuat ringkas: pilih layanan, isi data, lalu review order.
              Jika nomor HP sudah pernah dipakai, data customer bisa terdeteksi otomatis.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700">
                <Clock3 className="size-4 text-sky-700" />
                Estimasi layanan tampil di depan
              </div>
              <div className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700">
                <ShieldCheck className="size-4 text-sky-700" />
                Data customer tersimpan rapi
              </div>
            </div>
          </div>

          <Button
            render={<Link href="/" />}
            variant="outline"
            className="h-10 rounded-2xl bg-background"
          >
            <ChevronLeft className="size-4" />
            Kembali ke Beranda
          </Button>
        </div>

        <PublicOrderForm services={services} />
      </div>
    </main>
  );
}
