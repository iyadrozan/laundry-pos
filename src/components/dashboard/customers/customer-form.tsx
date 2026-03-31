"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createCustomer, updateCustomer } from "@/actions/customers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  customerSchema,
  normalizeIndonesianPhoneNumber,
  type CustomerInput,
} from "@/lib/validations/customer";
import type { Customer } from "@/types";

interface CustomerFormProps {
  customer?: Customer;
  onSuccess?: (customer?: Customer) => void;
}

export function CustomerForm({ customer, onSuccess }: CustomerFormProps) {
  const [isLoading, startTransition] = useTransition();
  const isEdit = !!customer;

  const form = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer?.name || "",
      phone: customer?.phone || "",
      email: customer?.email || "",
      address: customer?.address || "",
      notes: customer?.notes || "",
    },
  });

  function onSubmit(data: CustomerInput) {
    startTransition(async () => {
      try {
        const result = isEdit
          ? await updateCustomer(customer.id, data)
          : await createCustomer(data);

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        toast.success(
          isEdit ? "Customer berhasil diupdate" : "Customer berhasil ditambahkan",
        );
        onSuccess?.(result.data as Customer);
      } catch {
        toast.error("Terjadi kesalahan. Silakan coba lagi.");
      }
    });
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
      <div className="space-y-2">
        <Label htmlFor="name">Nama Lengkap</Label>
        <Input
          id="name"
          placeholder="John Doe"
          disabled={isLoading}
          {...form.register("name")}
        />
        {form.formState.errors.name ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Nomor HP</Label>
        <Input
          id="phone"
          placeholder="081234567890"
          disabled={isLoading}
          {...form.register("phone", {
            onBlur: (event) => {
              form.setValue(
                "phone",
                normalizeIndonesianPhoneNumber(event.target.value),
                {
                  shouldDirty: true,
                  shouldValidate: true,
                },
              );
            },
          })}
        />
        {form.formState.errors.phone ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.phone.message}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Bisa isi `0812...`, `62812...`, atau `+62812...`, lalu akan
          dinormalisasi ke format `08...`.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="john@example.com"
          disabled={isLoading}
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.email.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Alamat</Label>
        <Textarea
          id="address"
          rows={2}
          placeholder="Jl. Contoh No. 123, Kota"
          disabled={isLoading}
          {...form.register("address")}
        />
        {form.formState.errors.address ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.address.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Catatan</Label>
        <Textarea
          id="notes"
          rows={2}
          placeholder="Catatan khusus untuk customer ini..."
          disabled={isLoading}
          {...form.register("notes")}
        />
        {form.formState.errors.notes ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.notes.message}
          </p>
        ) : null}
      </div>

      <div className="flex justify-end pt-4">
        <Button type="submit" disabled={isLoading} className="rounded-2xl">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {isEdit ? "Menyimpan..." : "Menambahkan..."}
            </>
          ) : isEdit ? (
            "Simpan Perubahan"
          ) : (
            "Tambah Customer"
          )}
        </Button>
      </div>
    </form>
  );
}
