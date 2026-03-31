"use client";

import { useState, useTransition } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteCustomer } from "@/actions/customers";
import { CustomerDetailSheet } from "@/components/dashboard/customers/customer-detail-sheet";
import { CustomerDialog } from "@/components/dashboard/customers/customer-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPhone, formatRupiah } from "@/lib/utils";
import type { Customer } from "@/types";

interface CustomersTableProps {
  customers: Customer[];
}

export function CustomersTable({ customers }: CustomersTableProps) {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );
  const [isDeleting, startDeleteTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function handleDelete(customer: Customer) {
    setDeletingId(customer.id);

    startDeleteTransition(async () => {
      const result = await deleteCustomer(customer.id);

      if (result.success) {
        toast.success(`Customer ${customer.name} berhasil dihapus`);
      } else {
        toast.error(result.error);
      }

      setDeletingId(null);
    });
  }

  if (!customers.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <p className="text-base font-medium text-foreground">
          Belum ada customer ditemukan
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Tambahkan customer baru atau ubah kata kunci pencarian Anda.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 md:hidden">
        {customers.map((customer) => {
          const hasOrders = customer.total_orders > 0;
          const isCurrentDeleting = isDeleting && deletingId === customer.id;

          return (
            <div
              key={customer.id}
              className="rounded-[1.5rem] border border-border/70 bg-card p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-foreground">{customer.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatPhone(customer.phone)}
                  </p>
                </div>
                <Badge variant="outline">{customer.total_orders} order</Badge>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-muted/50 p-3">
                  <p className="text-muted-foreground">Email</p>
                  <p className="mt-1 font-medium text-foreground">
                    {customer.email || "-"}
                  </p>
                </div>
                <div className="rounded-2xl bg-muted/50 p-3">
                  <p className="text-muted-foreground">Total Belanja</p>
                  <p className="mt-1 font-medium text-foreground">
                    {formatRupiah(customer.total_spent)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedCustomerId(customer.id)}
                >
                  <Eye className="size-4" />
                  Detail
                </Button>

                <CustomerDialog customer={customer}>
                  <Button type="button" size="sm" variant="outline">
                    <Pencil className="size-4" />
                    Edit
                  </Button>
                </CustomerDialog>

                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={hasOrders || isCurrentDeleting}
                  onClick={() => handleDelete(customer)}
                >
                  <Trash2 className="size-4" />
                  {isCurrentDeleting ? "Menghapus..." : "Hapus"}
                </Button>
              </div>

              {hasOrders ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  Customer dengan order tidak bisa dihapus.
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Nomor HP</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Total Order</TableHead>
              <TableHead>Total Belanja</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => {
              const hasOrders = customer.total_orders > 0;
              const isCurrentDeleting =
                isDeleting && deletingId === customer.id;

              return (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell>{formatPhone(customer.phone)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {customer.email || "-"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{customer.total_orders}</Badge>
                  </TableCell>
                  <TableCell>{formatRupiah(customer.total_spent)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCustomerId(customer.id)}
                      >
                        <Eye className="size-4" />
                        Detail
                      </Button>

                      <CustomerDialog customer={customer}>
                        <Button type="button" size="sm" variant="outline">
                          <Pencil className="size-4" />
                          Edit
                        </Button>
                      </CustomerDialog>

                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={hasOrders || isCurrentDeleting}
                        onClick={() => handleDelete(customer)}
                      >
                        <Trash2 className="size-4" />
                        {isCurrentDeleting ? "Menghapus..." : "Hapus"}
                      </Button>
                    </div>
                    {hasOrders ? (
                      <p className="mt-2 text-right text-xs text-muted-foreground">
                        Customer dengan order tidak bisa dihapus.
                      </p>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <CustomerDetailSheet
        customerId={selectedCustomerId}
        open={!!selectedCustomerId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedCustomerId(null);
          }
        }}
      />
    </>
  );
}
