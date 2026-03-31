"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CustomerSearchProps {
  initialSearch?: string;
}

export function CustomerSearch({ initialSearch }: CustomerSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(() => initialSearch || "");

  function handleSearch(value: string) {
    const nextValue = value.trimStart();
    setSearch(nextValue);

    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (nextValue) {
        params.set("q", nextValue);
      } else {
        params.delete("q");
      }

      const queryString = params.toString();
      router.replace(
        queryString
          ? `/dashboard/customers?${queryString}`
          : "/dashboard/customers",
      );
    });
  }

  function handleClear() {
    setSearch("");
    startTransition(() => {
      router.replace("/dashboard/customers");
    });
  }

  return (
    <div className="relative max-w-xl">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={search}
        onChange={(event) => handleSearch(event.target.value)}
        placeholder="Cari nama atau nomor HP..."
        className="h-11 rounded-2xl bg-white/90 pl-10 pr-10"
      />
      {search ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
          onClick={handleClear}
        >
          <X className="h-4 w-4" />
        </Button>
      ) : null}
      {isPending ? (
        <div className="absolute right-10 top-1/2 -translate-y-1/2">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      ) : null}
    </div>
  );
}
