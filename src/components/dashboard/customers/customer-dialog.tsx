"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { CustomerForm } from "./customer-form";
import type { Customer } from "@/types";

interface CustomerDialogProps {
  children: React.ReactNode;
  customer?: Customer;
  onSuccess?: (customer?: Customer) => void;
}

export function CustomerDialog({
  children,
  customer,
  onSuccess,
}: CustomerDialogProps) {
  const [open, setOpen] = useState(false);
  const isEdit = !!customer;

  function handleSuccess(data?: Customer) {
    setOpen(false);
    onSuccess?.(data);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<div />}>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Customer" : "Tambah Customer Baru"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Ubah informasi customer di bawah ini"
              : "Isi data customer baru"}
          </DialogDescription>
        </DialogHeader>
        <CustomerForm customer={customer} onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
}
