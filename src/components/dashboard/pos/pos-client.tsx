"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Check,
  ChevronsUpDown,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { searchCustomers } from "@/actions/customers";
import { createPosOrder } from "@/app/(dashboard)/pos/actions";
import { CustomerDialog } from "@/components/dashboard/customers/customer-dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatPhone, formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/store/cart";
import type { Customer, PaymentMethod, Service } from "@/types";

const paymentMethods: { label: string; value: PaymentMethod }[] = [
  { label: "Cash", value: "cash" },
  { label: "Transfer", value: "transfer" },
  { label: "Midtrans", value: "midtrans" },
];

function parseNumericValue(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function ServiceQuantityDialog({ service }: { service: Service }) {
  const addItem = useCartStore((state) => state.addItem);
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  function handleAdd() {
    addItem(service, quantity, notes);
    toast.success(`${service.name} ditambahkan ke cart`);
    setQuantity(1);
    setNotes("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className="w-full rounded-2xl" />}
        onClick={() => setOpen(true)}
      >
        <Plus className="size-4" />
        Tambah
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Tambah ke Cart</DialogTitle>
          <DialogDescription>
            Atur quantity dan catatan untuk layanan {service.name}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-[1.4rem] border border-border/70 bg-muted/40 p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{service.icon}</span>
              <div>
                <p className="font-medium">{service.name}</p>
                <p className="text-sm text-muted-foreground">
                  {formatRupiah(service.price_per_kg)} / kg
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`qty-${service.id}`}>Quantity (kg)</Label>
            <Input
              id={`qty-${service.id}`}
              type="number"
              min={1}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value || 1))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`notes-${service.id}`}>Catatan Item</Label>
            <Textarea
              id={`notes-${service.id}`}
              rows={3}
              placeholder="Contoh: pisahkan warna putih"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <Button className="w-full rounded-2xl" onClick={handleAdd} type="button">
            Tambahkan ke Cart
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CustomerSelect() {
  const customer = useCartStore((state) => state.customer);
  const setCustomer = useCartStore((state) => state.setCustomer);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);

  function handleSearch(nextQuery: string) {
    setQuery(nextQuery);

    startTransition(async () => {
      const response = await searchCustomers(nextQuery);

      if (!response.success) {
        toast.error(response.error);
        return;
      }

      setResults((response.data ?? []) as Customer[]);
    });
  }

  function handleSelect(selectedCustomer: Customer) {
    setCustomer(selectedCustomer);
    setOpen(false);
  }

  return (
    <div className="space-y-2">
      <Label>Customer</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                role="combobox"
                className="h-11 w-full justify-between rounded-2xl"
              />
            }
          >
            {customer ? (
              <span className="truncate">
                {customer.name} • {formatPhone(customer.phone)}
              </span>
            ) : (
              <span className="text-muted-foreground">
                Pilih customer untuk order ini
              </span>
            )}
            <ChevronsUpDown className="ml-2 size-4 opacity-50" />
          </PopoverTrigger>
          <PopoverContent className="w-[min(92vw,420px)] p-0" align="start">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Cari nama atau nomor HP..."
                value={query}
                onValueChange={handleSearch}
              />
              <CommandList>
                <CommandEmpty>
                  {isPending ? "Mencari customer..." : "Customer tidak ditemukan"}
                </CommandEmpty>
                <CommandGroup heading="Hasil Pencarian">
                  {results.map((item) => (
                    <CommandItem
                      key={item.id}
                      value={`${item.name}-${item.phone}`}
                      onSelect={() => handleSelect(item)}
                    >
                      <Check
                        className={cn(
                          "mr-1 size-4",
                          customer?.id === item.id ? "opacity-100" : "opacity-0",
                        )}
                      />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate">{item.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatPhone(item.phone)}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <CustomerDialog
          onSuccess={(createdCustomer) => {
            if (createdCustomer) {
              setCustomer(createdCustomer);
            }
          }}
        >
          <Button type="button" variant="outline" className="h-11 rounded-2xl">
            <UserPlus className="size-4" />
            Baru
          </Button>
        </CustomerDialog>
      </div>
    </div>
  );
}

function CartSection() {
  const items = useCartStore((state) => state.items);
  const discount = useCartStore((state) => state.discount);
  const notes = useCartStore((state) => state.notes);
  const updateItemQuantity = useCartStore((state) => state.updateItemQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const setDiscount = useCartStore((state) => state.setDiscount);
  const setNotes = useCartStore((state) => state.setNotes);
  const getSubtotal = useCartStore((state) => state.getSubtotal);
  const getTotal = useCartStore((state) => state.getTotal);

  return (
    <Card className="overflow-hidden border-white/80 bg-white/92 shadow-sm shadow-sky-100/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShoppingCart className="size-5" />
          Cart Order
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.length ? (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.service.id}
                className="rounded-[1.3rem] border border-border/70 bg-muted/30 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{item.service.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatRupiah(item.service.price_per_kg)} / kg
                    </p>
                    {item.notes ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.notes}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeItem(item.service.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      onClick={() =>
                        updateItemQuantity(item.service.id, item.quantity - 1)
                      }
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span className="min-w-8 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      onClick={() =>
                        updateItemQuantity(item.service.id, item.quantity + 1)
                      }
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  <p className="font-medium">{formatRupiah(item.subtotal)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[1.4rem] border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            Cart masih kosong. Pilih layanan dari daftar di tab layanan.
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="discount">Diskon</Label>
          <Input
            id="discount"
            inputMode="numeric"
            placeholder="Rp 0"
            value={discount > 0 ? formatRupiah(discount) : ""}
            onChange={(event) => setDiscount(parseNumericValue(event.target.value))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="order-notes">Catatan Order</Label>
          <Textarea
            id="order-notes"
            rows={3}
            placeholder="Catatan umum untuk order ini"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>

        <div className="rounded-[1.5rem] border border-border/70 bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatRupiah(getSubtotal())}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Diskon</span>
            <span>- {formatRupiah(discount)}</span>
          </div>
          <div className="mt-4 flex items-center justify-between border-t pt-4">
            <span className="font-medium">Total</span>
            <span className="text-lg font-semibold">{formatRupiah(getTotal())}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CheckoutPanel({
  paymentMethod,
  setPaymentMethod,
}: {
  paymentMethod: PaymentMethod;
  setPaymentMethod: (value: PaymentMethod) => void;
}) {
  const customer = useCartStore((state) => state.customer);

  return (
    <Card className="overflow-hidden border-white/80 bg-white/92 shadow-sm shadow-sky-100/30">
      <CardHeader>
        <CardTitle>Checkout</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <CustomerSelect />

        {customer ? (
          <div className="rounded-[1.4rem] border border-border/70 bg-muted/30 p-4 text-sm">
            <p className="font-medium">{customer.name}</p>
            <p className="text-muted-foreground">{formatPhone(customer.phone)}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Total order: {customer.total_orders} • Total belanja:{" "}
              {formatRupiah(customer.total_spent)}
            </p>
          </div>
        ) : null}

        <div className="space-y-2">
          <Label>Metode Pembayaran</Label>
          <Select
            value={paymentMethod}
            onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
          >
            <SelectTrigger className="h-11 w-full rounded-2xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {paymentMethods.map((method) => (
                <SelectItem key={method.value} value={method.value}>
                  {method.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}

function ServicesCatalog({ activeServices }: { activeServices: Service[] }) {
  return (
    <Card className="overflow-hidden border-white/80 bg-white/92 shadow-sm shadow-sky-100/30">
      <CardHeader>
        <CardTitle>Layanan Laundry</CardTitle>
      </CardHeader>
      <CardContent>
        {activeServices.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {activeServices.map((service) => (
              <div
                key={service.id}
                className="rounded-[1.6rem] border border-border/70 bg-card p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-3xl">{service.icon}</span>
                    <h3 className="mt-3 font-medium">{service.name}</h3>
                    <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                      {service.description || "Layanan laundry siap dipilih"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 rounded-[1.2rem] bg-slate-50 p-3">
                  <p className="text-sm text-muted-foreground">Harga</p>
                  <p className="mt-1 font-semibold">
                    {formatRupiah(service.price_per_kg)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Estimasi {service.estimated_hours} jam
                  </p>
                </div>
                <div className="mt-4">
                  <ServiceQuantityDialog service={service} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[1.4rem] border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
            Belum ada service aktif yang bisa dipakai di POS.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function PosClient({ services }: { services: Service[] }) {
  const customer = useCartStore((state) => state.customer);
  const items = useCartStore((state) => state.items);
  const discount = useCartStore((state) => state.discount);
  const notes = useCartStore((state) => state.notes);
  const clearCart = useCartStore((state) => state.clearCart);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [isSubmitting, startTransition] = useTransition();

  const activeServices = useMemo(
    () => services.filter((service) => service.is_active),
    [services],
  );

  function handleCreateOrder() {
    if (!customer) {
      toast.error("Pilih customer terlebih dahulu");
      return;
    }

    if (!items.length) {
      toast.error("Cart masih kosong");
      return;
    }

    startTransition(async () => {
      const result = await createPosOrder({
        customerId: customer.id,
        items,
        discount,
        notes,
        paymentMethod,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      clearCart();
      setPaymentMethod("cash");
      toast.success(`Order ${result.data.order_number} berhasil dibuat`);
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[1.8rem] border border-white/80 bg-white/88 p-5 shadow-sm shadow-sky-100/30">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-700">
            Workspace POS
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
            Tambah item cepat, cek customer, lalu buat order tanpa pindah konteks
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-[1.6rem] border border-white/80 bg-white/90 p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">Item di Cart</p>
            <p className="mt-2 text-3xl font-semibold">{items.length}</p>
          </div>
          <div className="rounded-[1.6rem] border border-white/80 bg-white/90 p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">Customer Aktif</p>
            <p className="mt-2 text-base font-semibold">
              {customer?.name ?? "Belum dipilih"}
            </p>
          </div>
        </div>
      </div>

      <div className="hidden gap-6 xl:grid xl:grid-cols-[1.35fr_0.9fr]">
        <div className="space-y-6">
          <ServicesCatalog activeServices={activeServices} />
        </div>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <CheckoutPanel
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
          />
          <CartSection />
          <Button
            className="h-12 w-full rounded-2xl"
            disabled={isSubmitting || !items.length || !customer}
            onClick={handleCreateOrder}
            type="button"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Membuat order...
              </>
            ) : (
              "Buat Order"
            )}
          </Button>
        </div>
      </div>

      <div className="xl:hidden">
        <Tabs defaultValue="services" className="w-full">
          <TabsList variant="line" className="grid w-full grid-cols-2 rounded-[1.3rem] bg-white/85 p-1">
            <TabsTrigger value="services">Layanan</TabsTrigger>
            <TabsTrigger value="checkout">
              Checkout
              {items.length ? (
                <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary">
                  {items.length}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="services" className="mt-4">
            <ServicesCatalog activeServices={activeServices} />
          </TabsContent>

          <TabsContent value="checkout" className="mt-4 space-y-4">
            <CheckoutPanel
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
            />
            <CartSection />
            <Button
              className="h-12 w-full rounded-2xl"
              disabled={isSubmitting || !items.length || !customer}
              onClick={handleCreateOrder}
              type="button"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Membuat order...
                </>
              ) : (
                "Buat Order"
              )}
            </Button>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
