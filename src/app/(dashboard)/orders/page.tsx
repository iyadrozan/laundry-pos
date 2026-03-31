import { getOrders } from "@/app/(dashboard)/orders/actions";
import { OrderFilters } from "@/components/dashboard/orders/order-filters";
import { OrdersTable } from "@/components/dashboard/orders/orders-table";

type OrdersPageProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    payment?: string;
  }>;
};

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const { q, status, payment } = await searchParams;
  const result = await getOrders({
    search: q,
    status,
    payment,
  });

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-white/80 bg-white/88 px-5 py-6 shadow-sm shadow-sky-100/40">
        <h1 className="text-2xl font-bold">Orders</h1>
        <p className="mt-2 text-muted-foreground">
          Pantau status laundry, pembayaran, dan progres order customer.
        </p>
      </div>

      <OrderFilters
        initialSearch={q}
        initialStatus={status}
        initialPayment={payment}
      />

      {!result.success ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-600">
          {result.error}
        </div>
      ) : (
        <OrdersTable orders={result.data} />
      )}
    </div>
  );
}
