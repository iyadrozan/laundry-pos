import { getServices } from "@/app/(dashboard)/services/actions";
import { PosClient } from "@/components/dashboard/pos/pos-client";

export default async function PosPage() {
  const result = await getServices();

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/88 px-5 py-6 shadow-sm shadow-sky-100/40">
        <h1 className="text-2xl font-bold">POS / Buat Order</h1>
        <p className="mt-2 text-muted-foreground">
          Pilih layanan, tambahkan customer, lalu selesaikan checkout order.
        </p>
      </div>

      {!result.success ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-600">
          {result.error}
        </div>
      ) : (
        <PosClient services={result.data} />
      )}
    </div>
  );
}
