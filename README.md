# Laundry POS

`Laundry POS` adalah aplikasi Point of Sale untuk operasional laundry modern. Repo ini mencakup:

- halaman customer untuk melihat layanan, membuat order online, dan melacak status order
- dashboard admin untuk POS kasir, manajemen order, customer, dan layanan
- integrasi Supabase untuk autentikasi dan data
- integrasi Midtrans untuk pembayaran online

## Ringkasan Fitur

### Area Customer

- landing page layanan laundry
- form order online multi-step
- tracking order berdasarkan nomor HP
- pembayaran Midtrans Snap

### Area Dashboard Admin

- dashboard ringkasan operasional
- POS untuk membuat order walk-in
- manajemen order dan update status
- manajemen customer
- manajemen layanan

## Stack Teknologi

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui berbasis `@base-ui/react`
- Supabase
- Midtrans
- Zustand
- React Hook Form + Zod
- Recharts

## Struktur Folder

```text
src/
  app/
    (dashboard)/        # area admin
    api/                # route handler webhook dan pembayaran
    order/              # order online customer
    track-order/        # tracking order customer
    login/              # autentikasi admin
  actions/              # server actions lintas modul
  components/
    dashboard/          # komponen dashboard admin
    order/              # komponen area customer
    services/           # form layanan
    ui/                 # komponen UI shadcn
  lib/
    supabase/           # client/server/admin config Supabase
    validations/        # schema validasi Zod
  store/                # state POS berbasis Zustand
  types/                # type utama aplikasi
```

## Kebutuhan Sistem

- Node.js 20 atau lebih baru
- npm 10 atau lebih baru
- project Supabase
- akun Midtrans Sandbox atau Production

## Environment Variables

Buat file `.env.local` berdasarkan `.env.example`.

Variabel yang digunakan:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

MIDTRANS_SERVER_KEY=
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Keterangan singkat:

- `NEXT_PUBLIC_SUPABASE_URL`: URL project Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: anon key Supabase untuk client
- `SUPABASE_SERVICE_ROLE_KEY`: service role key Supabase untuk operasi admin/server
- `MIDTRANS_SERVER_KEY`: server key Midtrans
- `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`: client key Midtrans untuk Snap di browser
- `MIDTRANS_IS_PRODUCTION`: `true` untuk production, `false` untuk sandbox
- `NEXT_PUBLIC_APP_URL`: base URL aplikasi

## Instalasi

```bash
npm install
cp .env.example .env.local
```

Lalu isi `.env.local` dengan kredensial Anda.

## Menjalankan Project

### Development

```bash
npm run dev
```

Default URL:

- customer: `http://localhost:3000/`
- admin login: `http://localhost:3000/login`

### Build Production

```bash
npm run build
npm run start
```

### Lint

```bash
npm run lint
```

## Alur Penggunaan

### Customer

1. Buka halaman utama.
2. Pilih layanan.
3. Isi data customer.
4. Konfirmasi order.
5. Bayar lewat Midtrans atau pilih bayar di outlet.
6. Lacak progres order di halaman tracking menggunakan nomor HP.

### Admin

1. Login ke dashboard.
2. Buat order walk-in dari halaman POS atau pantau order online.
3. Update status order dari `pending` sampai `picked_up`.
4. Kelola customer dan layanan dari dashboard.

## Modul Utama

### POS

POS menggunakan state lokal dengan Zustand untuk:

- cart layanan
- customer aktif
- diskon
- catatan order
- total checkout

### Order

Status order yang digunakan:

- `pending`
- `processing`
- `ready`
- `picked_up`
- `cancelled`

Status pembayaran:

- `unpaid`
- `paid`
- `refunded`

Metode pembayaran:

- `cash`
- `transfer`
- `midtrans`

## Integrasi Supabase

Supabase dipakai untuk:

- autentikasi admin
- penyimpanan layanan
- data customer
- order dan order item
- pencatatan pembayaran

File penting:

- `src/lib/supabase/config.ts`
- `src/lib/supabase/server.ts`
- `src/lib/supabase/admin.ts`

## Integrasi Midtrans

Midtrans dipakai untuk:

- membuat transaksi Snap
- sinkronisasi status pembayaran
- webhook pembayaran

File penting:

- `src/lib/midtrans.ts`
- `src/app/api/payments/snap/route.ts`
- `src/app/api/payments/webhook/route.ts`
- `src/app/api/payments/sync/route.ts`

## Catatan Deployment

Sebelum deploy ke Vercel atau platform lain, pastikan:

- semua environment variable production sudah diisi
- `MIDTRANS_IS_PRODUCTION=true` bila memakai akun live
- `NEXT_PUBLIC_APP_URL` mengarah ke domain production
- endpoint webhook Midtrans diarahkan ke route aplikasi yang benar

## Keamanan Repo

Repo ini sudah dikonfigurasi agar file lokal dan file agent tidak ikut ter-push, termasuk:

- `.env*`
- `.codex/`
- `.claude/`
- `.cursor/`
- `.agents/`
- `AGENTS.md`
- `CLAUDE.md`

## Pengembangan Selanjutnya

Beberapa area yang cocok untuk iterasi berikutnya:

- dokumentasi skema database Supabase
- pengujian end-to-end untuk flow order dan pembayaran
- audit akses role admin
- export laporan transaksi

## Lisensi

Belum ditentukan.
