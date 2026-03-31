import { Suspense } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { getCustomers } from "@/actions/customers";
import { CustomersTable } from "@/components/dashboard/customers/customers-table";
import { CustomerDialog } from "@/components/dashboard/customers/customer-dialog";
import { CustomerSearch } from "@/components/dashboard/customers/customer-search";

interface CustomersPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  const { q } = await searchParams;
  const result = await getCustomers(q);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[2rem] border border-white/80 bg-white/88 px-5 py-6 shadow-sm shadow-sky-100/40 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="mt-2 text-muted-foreground">Kelola data pelanggan laundry</p>
        </div>
        <CustomerDialog>
          <Button className="rounded-2xl">
            <Plus className="mr-2 h-4 w-4" />
            Tambah Customer
          </Button>
        </CustomerDialog>
      </div>

      {/* Search */}
      <CustomerSearch initialSearch={q} />

      {!result.success ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-red-600">{result.error}</p>
        </div>
      ) : (
        <Suspense fallback={<TableSkeleton />}>
          <CustomersTable customers={result.data || []} />
        </Suspense>
      )}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
