import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils";
import type { Service } from "@/types";

const faqs = [
  {
    question: "Berapa lama proses laundry selesai?",
    answer:
      "Tergantung jenis layanan yang dipilih. Kami menyediakan opsi reguler dan express dengan estimasi waktu yang jelas di setiap layanan.",
  },
  {
    question: "Apakah bisa tracking status order?",
    answer:
      "Bisa. Setiap order punya nomor order dan status yang terus diperbarui sehingga Anda bisa memantau progres laundry secara realtime.",
  },
  {
    question: "Bagaimana cara pembayaran?",
    answer:
      "Kami menerima pembayaran cash, transfer, dan metode digital tertentu sesuai channel yang tersedia di outlet.",
  },
  {
    question: "Apakah bisa request catatan khusus?",
    answer:
      "Tentu. Anda bisa menambahkan catatan seperti parfum khusus, pisah warna, atau penanganan tertentu saat membuat order.",
  },
  {
    question: "Apakah ada layanan untuk bed cover atau sepatu?",
    answer:
      "Ya. Jika layanan tersebut aktif di outlet Anda, semua harga dan jenis layanan akan tampil di section layanan halaman ini.",
  },
];

const serviceHighlights = [
  {
    icon: Clock3,
    title: "Estimasi jelas",
    text: "Regular sampai express ditampilkan sejak awal agar Anda bisa pilih ritme yang paling pas.",
  },
  {
    icon: ShieldCheck,
    title: "Penanganan rapi",
    text: "Catatan order dan preferensi customer tersimpan agar proses lebih konsisten.",
  },
  {
    icon: Wallet,
    title: "Harga terbuka",
    text: "Harga per kg dan total estimasi muncul langsung sebelum checkout.",
  },
  {
    icon: MapPin,
    title: "Tracking cepat",
    text: "Cukup pakai nomor HP untuk melihat status terbaru tanpa perlu login.",
  },
];

async function getLandingServices() {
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

export default async function HomePage() {
  const services = await getLandingServices();

  return (
    <main className="min-h-screen text-slate-950">
      <header className="sticky top-0 z-40 border-b border-white/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-sky-300/30">
              <Sparkles className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">
                BlueWash Laundry
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Cepat, rapi, mudah dipantau
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#layanan" className="transition hover:text-foreground">
              Layanan
            </a>
            <a href="#cara-order" className="transition hover:text-foreground">
              Cara Order
            </a>
            <a href="#faq" className="transition hover:text-foreground">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              render={<Link href="/track-order" />}
              variant="outline"
              className="hidden sm:inline-flex"
            >
              Track
            </Button>
            <Button render={<Link href="/order" />} className="shadow-lg shadow-sky-300/20">
              Order Sekarang
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[32rem] bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.16),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.18),_transparent_36%)]" />
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-20">
          <div className="relative space-y-6">
            <Badge className="rounded-full border border-sky-200/80 bg-white/85 px-4 py-1.5 text-sky-700 shadow-sm">
              <Star className="mr-1 size-3.5 fill-current" />
              Laundry online yang terasa seperti layanan concierge
            </Badge>

            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Order laundry dari ponsel, pantau prosesnya tanpa bolak-balik chat.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                BlueWash menyederhanakan proses laundry dari pilih layanan,
                checkout, pembayaran, sampai tracking. Semua dirancang supaya
                cepat dipakai di layar kecil dan tetap nyaman di desktop.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button render={<Link href="/order" />} size="lg" className="h-11 rounded-2xl px-5">
                Mulai Order
                <ArrowRight className="size-4" />
              </Button>
              <Button
                render={<Link href="/track-order" />}
                size="lg"
                variant="outline"
                className="h-11 rounded-2xl bg-white/80"
              >
                Cek Status Laundry
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { value: "< 3 menit", label: "untuk buat order baru" },
                { value: "Realtime", label: "tracking status order" },
                { value: "1 nomor HP", label: "untuk semua riwayat" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-3xl border border-white/70 bg-white/80 p-4 shadow-sm shadow-sky-100/60 backdrop-blur"
                >
                  <p className="text-lg font-semibold tracking-tight text-slate-950">
                    {item.value}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-slate-950 p-5 text-white shadow-[0_28px_90px_-36px_rgba(14,165,233,0.45)]">
              <div className="rounded-[1.75rem] bg-[linear-gradient(160deg,_rgba(14,165,233,0.95)_0%,_rgba(37,99,235,0.96)_52%,_rgba(15,23,42,1)_100%)] p-6">
                <p className="text-sm font-medium text-sky-100">Status layanan hari ini</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                    <p className="text-xs uppercase tracking-[0.2em] text-sky-100/80">
                      Order aktif
                    </p>
                    <p className="mt-2 text-3xl font-semibold">128</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                    <p className="text-xs uppercase tracking-[0.2em] text-sky-100/80">
                      Selesai hari ini
                    </p>
                    <p className="mt-2 text-3xl font-semibold">96</p>
                  </div>
                </div>
                <p className="mt-5 max-w-sm text-sm leading-6 text-sky-50/90">
                  Dashboard dan halaman customer memakai sumber data yang sama,
                  jadi status yang Anda lihat tetap sinkron dengan operasional outlet.
                </p>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {serviceHighlights.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-3xl border border-white/10 bg-white/5 p-4"
                  >
                    <item.icon className="size-5 text-sky-300" />
                    <h2 className="mt-3 font-medium">{item.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="layanan" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-sky-700">
              Layanan Aktif
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Pilih jenis laundry berdasarkan kebutuhan, kecepatan, dan budget
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
            Harga dan estimasi di bawah diambil langsung dari data layanan aktif.
            Jadi pelanggan melihat katalog yang sama dengan operator outlet.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.length ? (
            services.map((service) => (
              <Card
                key={service.id}
                className="overflow-hidden border-white/80 bg-white/88 shadow-sm shadow-sky-100/60"
              >
                <CardContent className="space-y-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-2xl">
                        {service.icon}
                      </div>
                      <div>
                        <h3 className="font-medium text-slate-950">{service.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          Estimasi {service.estimated_hours} jam
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="rounded-full bg-sky-50 text-sky-700">
                      {service.estimated_hours <= 6 ? "Fast lane" : "Regular"}
                    </Badge>
                  </div>

                  <p className="text-sm leading-7 text-muted-foreground">
                    {service.description ||
                      "Layanan laundry praktis untuk pakaian harian dan kebutuhan outlet modern."}
                  </p>

                  <div className="flex items-end justify-between rounded-3xl bg-slate-50 p-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Mulai dari</p>
                      <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
                        {formatRupiah(service.price_per_kg)}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">/ kg</p>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="rounded-[2rem] border border-dashed border-sky-200 bg-white/80 px-6 py-14 text-center text-muted-foreground md:col-span-2 xl:col-span-3">
              Layanan belum tersedia untuk ditampilkan saat ini.
            </div>
          )}
        </div>
      </section>

      <section id="cara-order" className="bg-slate-950 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-sky-300">
              Cara Order
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Flow ringkas yang dibuat khusus untuk mobile-first checkout
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Pilih layanan",
                text: "Pilih item yang dibutuhkan lalu atur quantity langsung dari kartu layanan.",
              },
              {
                title: "Isi data",
                text: "Nomor HP akan membantu mendeteksi customer lama agar isi form lebih cepat.",
              },
              {
                title: "Konfirmasi & bayar",
                text: "Review ringkasan total sebelum lanjut ke Midtrans atau bayar di outlet.",
              },
              {
                title: "Pantau progres",
                text: "Setelah order masuk, status laundry bisa dicek kapan saja lewat halaman tracking.",
              },
            ].map((step, index) => (
              <div
                key={step.title}
                className="rounded-[2rem] border border-white/10 bg-white/5 p-6"
              >
                <div className="flex size-11 items-center justify-center rounded-full bg-sky-300 text-sm font-semibold text-slate-950">
                  0{index + 1}
                </div>
                <h3 className="mt-5 text-xl font-medium">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-300">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-sky-700">
              Kenapa BlueWash
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Pengalaman customer yang cepat tidak harus terasa kaku
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                title: "Cepat di layar kecil",
                text: "CTA utama selalu dekat dan form dipecah menjadi langkah yang mudah diikuti.",
              },
              {
                title: "Info penting di depan",
                text: "Harga, estimasi, dan status order tampil tanpa harus menggali terlalu dalam.",
              },
              {
                title: "Konsisten dengan outlet",
                text: "Data layanan dan order berasal dari sumber yang sama dengan dashboard admin.",
              },
              {
                title: "Siap untuk repeat order",
                text: "Customer lama lebih cepat checkout karena data dasar bisa terisi kembali otomatis.",
              },
            ].map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-[2rem] border border-white/70 bg-white/85 p-5 shadow-sm"
              >
                <CheckCircle2 className="size-5 text-sky-600" />
                <h3 className="mt-4 text-lg font-medium text-slate-950">
                  {benefit.title}
                </h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {benefit.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-sky-700">
            FAQ
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Pertanyaan yang sering muncul sebelum order
          </h2>
        </div>

        <Accordion
          className="mt-8 rounded-[2rem] border border-white/80 bg-white/88 px-5 py-2 shadow-sm"
          defaultValue={faqs[0] ? [faqs[0].question] : []}
        >
          {faqs.map((item) => (
            <AccordionItem key={item.question} value={item.question}>
              <AccordionHeader>
                <AccordionTrigger className="py-5 text-left text-base text-slate-950">
                  {item.question}
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionContent className="text-sm leading-7 text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <footer className="border-t border-white/70 bg-slate-950 py-12 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr_0.9fr] lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <Sparkles className="size-5" />
              </div>
              <div>
                <p className="font-semibold text-white">BlueWash Laundry</p>
                <p className="text-sm text-slate-400">Laundry cepat dan praktis</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-7 text-slate-400">
              Solusi laundry modern untuk pelanggan yang ingin proses lebih rapi,
              cepat, dan mudah dipantau dari awal sampai selesai.
            </p>
          </div>

          <div>
            <h3 className="font-medium text-white">Kontak</h3>
            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <p>Jl. Kebersihan No. 21, Makassar</p>
              <p>+62 812-0000-1234</p>
              <p>hello@bluewash.id</p>
            </div>
          </div>

          <div>
            <h3 className="font-medium text-white">Akses Cepat</h3>
            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <p>
                <a href="#layanan" className="hover:text-white">
                  Layanan
                </a>
              </p>
              <p>
                <a href="#cara-order" className="hover:text-white">
                  Cara Order
                </a>
              </p>
              <p>
                <a href="#faq" className="hover:text-white">
                  FAQ
                </a>
              </p>
              <p>
                <Link href="/track-order" className="hover:text-white">
                  Track Order
                </Link>
              </p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
