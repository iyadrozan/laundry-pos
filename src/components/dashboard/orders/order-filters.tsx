"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type OrderFiltersProps = {
  initialSearch?: string;
  initialStatus?: string;
  initialPayment?: string;
};

export function OrderFilters({
  initialSearch = "",
  initialStatus = "all",
  initialPayment = "all",
}: OrderFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(initialSearch);
  const [statusValue, setStatusValue] = useState(initialStatus);
  const [paymentValue, setPaymentValue] = useState(initialPayment);
  const [isPending, startTransition] = useTransition();

  const replaceWithParams = useCallback((next: {
    search: string;
    status: string;
    payment: string;
  }) => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (next.search) {
        params.set("q", next.search);
      } else {
        params.delete("q");
      }

      if (next.status !== "all") {
        params.set("status", next.status);
      } else {
        params.delete("status");
      }

      if (next.payment !== "all") {
        params.set("payment", next.payment);
      } else {
        params.delete("payment");
      }

      const queryString = params.toString();
      const currentQuery = searchParams.toString();

      if (queryString === currentQuery) {
        return;
      }

      router.replace(queryString ? `/orders?${queryString}` : "/orders");
    });
  }, [router, searchParams]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      replaceWithParams({
        search,
        status: statusValue,
        payment: paymentValue,
      });
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [paymentValue, replaceWithParams, search, statusValue]);

  return (
    <div className="flex flex-col gap-3 rounded-[1.8rem] border border-white/80 bg-white/90 p-4 shadow-sm shadow-sky-100/30 lg:flex-row lg:items-center">
      <div className="relative min-w-0 flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
          placeholder="Cari order number atau customer..."
          className="h-11 rounded-2xl bg-background pl-10 pr-10"
        />
        {search ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute right-1 top-1/2 -translate-y-1/2"
            onClick={() => {
              setSearch("");
            }}
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:w-[380px]">
        <Select
          value={statusValue}
          onValueChange={(value) => setStatusValue(value ?? "all")}
        >
          <SelectTrigger className="h-11 w-full rounded-2xl bg-background">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="processing">Processing</SelectItem>
            <SelectItem value="ready">Ready</SelectItem>
            <SelectItem value="picked_up">Picked Up</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={paymentValue}
          onValueChange={(value) => setPaymentValue(value ?? "all")}
        >
          <SelectTrigger className="h-11 w-full rounded-2xl bg-background">
            <SelectValue placeholder="Filter pembayaran" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Pembayaran</SelectItem>
            <SelectItem value="unpaid">Belum Bayar</SelectItem>
            <SelectItem value="paid">Lunas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isPending ? (
        <div className="flex items-center justify-end text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
        </div>
      ) : null}
    </div>
  );
}
