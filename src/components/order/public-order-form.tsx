"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CircleDashed,
  CreditCard,
  Loader2,
  PhoneCall,
  ShoppingBag,
  Sparkles,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  createPublicOrder,
  findExistingCustomerByPhone,
  type PublicOrderInput,
} from "@/app/order/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatPhone, formatRupiah } from "@/lib/utils";
import {
  customerSchema,
  normalizeIndonesianPhoneNumber,
} from "@/lib/validations/customer";
import type { PaymentMethod, Service } from "@/types";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options?: {
          onSuccess?: (result: { order_id?: string }) => void;
          onPending?: (result: { order_id?: string }) => void;
          onError?: (result: { order_id?: string }) => void;
          onClose?: () => void;
        },
      ) => void;
    };
  }
}

async function syncMidtransPaymentStatus(payload: {
  orderNumber: string;
  midtransOrderId?: string;
  statusOverride?: "failed" | "expired";
}) {
  await fetch("/api/payments/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

const orderCustomerSchema = customerSchema.extend({
  orderNotes: z
    .string()
    .trim()
    .max(500, "Catatan order maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
});

type OrderCustomerFormValues = z.infer<typeof orderCustomerSchema>;

type PublicOrderFormProps = {
  services: Service[];
};

type SuccessState = {
  orderNumber: string;
  phone: string;
};

const steps = [
  {
    id: 1,
    title: "Pilih Layanan",
    description: "Tentukan layanan dan quantity yang ingin dipesan.",
    icon: ShoppingBag,
  },
  {
    id: 2,
    title: "Isi Data",
    description: "Lengkapi data pelanggan dan catatan order jika perlu.",
    icon: UserRound,
  },
  {
    id: 3,
    title: "Konfirmasi",
    description: "Periksa ringkasan total sebelum kirim order.",
    icon: CheckCircle2,
  },
] as const;

export function PublicOrderForm({ services }: PublicOrderFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [itemError, setItemError] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [existingCustomerLabel, setExistingCustomerLabel] = useState<string | null>(
    null,
  );
  const [successState, setSuccessState] = useState<SuccessState | null>(null);
  const [isSubmitting, startSubmitting] = useTransition();
  const [isLookingUpCustomer, startLookingUpCustomer] = useTransition();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("midtrans");
  const lookupPhoneRef = useRef("");

  const form = useForm<OrderCustomerFormValues>({
    resolver: zodResolver(orderCustomerSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      address: "",
      notes: "",
      orderNotes: "",
    },
  });

  const watchedPhone = useWatch({
    control: form.control,
    name: "phone",
  });
  const watchedOrderNotes = useWatch({
    control: form.control,
    name: "orderNotes",
  });
  const normalizedWatchedPhone = normalizeIndonesianPhoneNumber(watchedPhone ?? "");

  const selectedItems = services
    .filter((service) => (quantities[service.id] ?? 0) > 0)
    .map((service) => {
      const quantity = quantities[service.id] ?? 0;

      return {
        service,
        quantity,
        subtotal: service.price_per_kg * quantity,
      };
    });

  const subtotal = selectedItems.reduce((total, item) => total + item.subtotal, 0);
  const totalItems = selectedItems.reduce((total, item) => total + item.quantity, 0);

  useEffect(() => {
    if (normalizedWatchedPhone.length < 10) {
      lookupPhoneRef.current = "";
      return;
    }

    if (lookupPhoneRef.current === normalizedWatchedPhone) {
      return;
    }

    const timeout = window.setTimeout(() => {
      lookupPhoneRef.current = normalizedWatchedPhone;

      startLookingUpCustomer(async () => {
        const result = await findExistingCustomerByPhone(normalizedWatchedPhone);

        if (!result.success) {
          setExistingCustomerLabel(null);
          return;
        }

        if (!result.data) {
          setExistingCustomerLabel(
            "Nomor ini belum terdaftar. Kami akan membuat customer baru saat order dikirim.",
          );
          return;
        }

        setExistingCustomerLabel(
          `Customer ditemukan: ${result.data.name}. Data akan dipakai sebagai dasar pengisian.`,
        );

        if (!form.getFieldState("name").isDirty) {
          form.setValue("name", result.data.name, { shouldValidate: true });
        }

        if (!form.getFieldState("email").isDirty) {
          form.setValue("email", result.data.email ?? "", { shouldValidate: true });
        }

        if (!form.getFieldState("address").isDirty) {
          form.setValue("address", result.data.address ?? "", { shouldValidate: true });
        }

        if (!form.getFieldState("notes").isDirty) {
          form.setValue("notes", result.data.notes ?? "", { shouldValidate: true });
        }
      });
    }, 450);

    return () => window.clearTimeout(timeout);
  }, [form, normalizedWatchedPhone]);

  const updateQuantity = (serviceId: string, nextQuantity: number) => {
    setQuantities((current) => {
      if (nextQuantity <= 0) {
        const next = { ...current };
        delete next[serviceId];
        return next;
      }

      return {
        ...current,
        [serviceId]: nextQuantity,
      };
    });
    setItemError(null);
  };

  const handleNextStep = async () => {
    if (currentStep === 1) {
      if (!selectedItems.length) {
        setItemError("Pilih minimal satu layanan untuk melanjutkan.");
        return;
      }

      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      const isValid = await form.trigger([
        "name",
        "phone",
        "email",
        "address",
        "notes",
        "orderNotes",
      ]);

      if (!isValid) {
        return;
      }

      setCurrentStep(3);
    }
  };

  const handlePreviousStep = () => {
    setCurrentStep((step) => Math.max(1, step - 1));
  };

  const handleSubmit = (values: OrderCustomerFormValues) => {
    if (!selectedItems.length) {
      setCurrentStep(1);
      setItemError("Pilih minimal satu layanan untuk melanjutkan.");
      return;
    }

    startSubmitting(async () => {
      const payload: PublicOrderInput = {
        items: selectedItems.map((item) => ({
          serviceId: item.service.id,
          quantity: item.quantity,
        })),
        customer: {
          name: values.name,
          phone: values.phone,
          email: values.email || undefined,
          address: values.address || undefined,
          notes: values.notes || undefined,
        },
        orderNotes: values.orderNotes || undefined,
        paymentMethod:
          paymentMethod === "midtrans" ? "midtrans" : "cash",
      };

      const result = await createPublicOrder(payload);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      if (paymentMethod === "midtrans") {
        const snapResponse = await fetch("/api/payments/snap", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId: result.data.orderId,
          }),
        });
        const snapResult = (await snapResponse.json()) as
          | {
              success: true;
              data: {
                token: string;
              };
            }
          | {
              success: false;
              error: string;
            };

        if (!snapResponse.ok || !snapResult.success) {
          toast.error(
            snapResult.success ? "Gagal membuka pembayaran" : snapResult.error,
          );
          return;
        }

        if (!window.snap) {
          toast.error("Midtrans Snap belum siap. Coba beberapa detik lagi.");
          return;
        }

        window.snap.pay(snapResult.data.token, {
          onSuccess: async (snapPayload) => {
            await syncMidtransPaymentStatus({
              orderNumber: result.data.orderNumber,
              midtransOrderId: snapPayload.order_id,
            });
            window.location.assign(
              `/payment/success?order=${encodeURIComponent(result.data.orderNumber)}&phone=${encodeURIComponent(result.data.phone)}&status=success`,
            );
          },
          onPending: async (snapPayload) => {
            await syncMidtransPaymentStatus({
              orderNumber: result.data.orderNumber,
              midtransOrderId: snapPayload.order_id,
            });
            window.location.assign(
              `/payment/success?order=${encodeURIComponent(result.data.orderNumber)}&phone=${encodeURIComponent(result.data.phone)}&status=pending`,
            );
          },
          onError: async (snapPayload) => {
            await syncMidtransPaymentStatus({
              orderNumber: result.data.orderNumber,
              midtransOrderId: snapPayload.order_id,
            });
            window.location.assign(
              `/payment/success?order=${encodeURIComponent(result.data.orderNumber)}&phone=${encodeURIComponent(result.data.phone)}&status=failed`,
            );
          },
          onClose: () => {
            void syncMidtransPaymentStatus({
              orderNumber: result.data.orderNumber,
              statusOverride: "failed",
            }).finally(() => {
              window.location.assign(
                `/payment/success?order=${encodeURIComponent(result.data.orderNumber)}&phone=${encodeURIComponent(result.data.phone)}&status=failed`,
              );
            });
          },
        });

        toast.success("Popup pembayaran dibuka");
        return;
      }

      setSuccessState({
        orderNumber: result.data.orderNumber,
        phone: result.data.phone,
      });

      toast.success("Order berhasil dibuat");
      setQuantities({});
      setExistingCustomerLabel(null);
      lookupPhoneRef.current = "";
      form.reset();
      setCurrentStep(1);
      setPaymentMethod("midtrans");
    });
  };

  const handleFinalSubmit = () => {
    void form.handleSubmit(handleSubmit)();
  };

  if (successState) {
    return (
      <Card className="overflow-hidden border-white/80 bg-white/92 shadow-xl shadow-sky-100/60">
        <CardContent className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
          <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 shadow-sm">
            <CheckCircle2 className="size-8" />
          </div>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">
            Order Anda sudah masuk
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
            Tim kami akan segera memproses laundry Anda. Simpan nomor order ini
            untuk memudahkan tracking.
          </p>

          <div className="mt-8 w-full max-w-lg rounded-[2rem] border border-sky-100 bg-[linear-gradient(180deg,_rgba(240,249,255,1)_0%,_rgba(255,255,255,1)_100%)] p-6">
            <p className="text-sm text-slate-500">Nomor Order</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-sky-700">
              {successState.orderNumber}
            </p>
            <p className="mt-4 text-sm text-slate-600">
              Tracking tersedia dengan nomor HP{" "}
              <span className="font-medium">{formatPhone(successState.phone)}</span>
            </p>
          </div>

          <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <Button
              render={
                <Link href={`/track-order?phone=${encodeURIComponent(successState.phone)}`} />
              }
              className="bg-sky-600 text-white hover:bg-sky-700"
            >
              Track Order
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-sky-200"
              onClick={() => setSuccessState(null)}
            >
              Buat Order Baru
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <Card className="overflow-hidden border-white/80 bg-white/88 shadow-sm shadow-sky-100/70">
          <CardHeader className="space-y-4">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-sky-700">
              <Sparkles className="size-3.5" />
              Checkout 3 Langkah
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {steps.map((step) => {
                const Icon = step.icon;
                const isActive = currentStep === step.id;
                const isCompleted = currentStep > step.id;

                return (
                  <div
                    key={step.id}
                    className={`rounded-[1.6rem] border p-4 transition ${
                      isActive
                        ? "border-sky-300 bg-sky-50 shadow-sm shadow-sky-100"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-slate-200 bg-slate-50/90"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex size-10 items-center justify-center rounded-full ${
                          isActive
                            ? "bg-sky-600 text-white"
                            : isCompleted
                              ? "bg-emerald-600 text-white"
                              : "bg-white text-slate-500"
                        }`}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">
                          Step {step.id}
                        </p>
                        <p className="font-medium text-slate-950">{step.title}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardHeader>
        </Card>

        <Card className="overflow-hidden border-white/80 bg-white/92 shadow-xl shadow-sky-100/60">
          <CardHeader>
            <CardTitle>{steps[currentStep - 1]?.title}</CardTitle>
            <CardDescription>{steps[currentStep - 1]?.description}</CardDescription>
          </CardHeader>

          <CardContent>
            {currentStep === 1 ? (
              services.length ? (
                <div className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    {services.map((service) => {
                      const quantity = quantities[service.id] ?? 0;

                      return (
                        <div
                          key={service.id}
                          className={`rounded-[1.8rem] border p-5 transition ${
                            quantity > 0
                              ? "border-sky-300 bg-sky-50/80 shadow-sm shadow-sky-100"
                              : "border-slate-200 bg-white/95"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex gap-3">
                              <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-2xl">
                                {service.icon}
                              </div>
                              <div>
                                <h3 className="font-medium text-slate-950">{service.name}</h3>
                                <p className="mt-1 text-sm leading-6 text-slate-600">
                                  {service.description ||
                                    "Layanan laundry yang cepat, rapi, dan cocok untuk kebutuhan harian."}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className="border-sky-200 bg-white text-sky-700"
                            >
                              {service.estimated_hours} jam
                            </Badge>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm text-slate-500">Harga per kg</p>
                              <p className="text-2xl font-semibold tracking-tight text-sky-700">
                                {formatRupiah(service.price_per_kg)}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1 shadow-sm">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={isSubmitting || quantity <= 0}
                                onClick={() => updateQuantity(service.id, quantity - 1)}
                              >
                                -
                              </Button>
                              <div className="min-w-9 text-center text-sm font-medium text-slate-950">
                                {quantity}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={isSubmitting}
                                onClick={() => updateQuantity(service.id, quantity + 1)}
                              >
                                +
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {itemError ? (
                    <p className="text-sm text-destructive">{itemError}</p>
                  ) : null}

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      className="rounded-2xl px-4 shadow-lg shadow-sky-200/50"
                      onClick={handleNextStep}
                    >
                      Lanjut Isi Data
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-dashed border-sky-200 bg-sky-50/50 px-6 py-16 text-center">
                  <CircleDashed className="mx-auto size-8 text-sky-500" />
                  <p className="mt-4 font-medium text-slate-950">
                    Belum ada layanan aktif
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Layanan akan tampil di sini begitu outlet mengaktifkannya.
                  </p>
                </div>
              )
            ) : null}

            {currentStep === 2 ? (
                <div className="space-y-5">
                  <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="customer-phone">Nomor HP</Label>
                    <Input
                      id="customer-phone"
                      placeholder="081234567890"
                      autoComplete="tel"
                      disabled={isSubmitting}
                      aria-invalid={!!form.formState.errors.phone}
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
                    {isLookingUpCustomer ? (
                      <p className="text-sm text-sky-700">Mengecek customer...</p>
                    ) : normalizedWatchedPhone.length >= 10 && existingCustomerLabel ? (
                      <p className="text-sm text-sky-700">{existingCustomerLabel}</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-name">Nama</Label>
                    <Input
                      id="customer-name"
                      placeholder="Nama lengkap"
                      autoComplete="name"
                      disabled={isSubmitting}
                      aria-invalid={!!form.formState.errors.name}
                      {...form.register("name")}
                    />
                    {form.formState.errors.name ? (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.name.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-email">Email</Label>
                    <Input
                      id="customer-email"
                      type="email"
                      placeholder="opsional@contoh.id"
                      autoComplete="email"
                      disabled={isSubmitting}
                      aria-invalid={!!form.formState.errors.email}
                      {...form.register("email")}
                    />
                    {form.formState.errors.email ? (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customer-address">Alamat</Label>
                  <Textarea
                    id="customer-address"
                    placeholder="Alamat penjemputan atau informasi lokasi"
                    disabled={isSubmitting}
                    aria-invalid={!!form.formState.errors.address}
                    {...form.register("address")}
                  />
                  {form.formState.errors.address ? (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.address.message}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="customer-notes">Catatan Customer</Label>
                    <Textarea
                      id="customer-notes"
                      placeholder="Contoh: alergi parfum kuat"
                      disabled={isSubmitting}
                      aria-invalid={!!form.formState.errors.notes}
                      {...form.register("notes")}
                    />
                    {form.formState.errors.notes ? (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.notes.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="order-notes">Catatan Order</Label>
                    <Textarea
                      id="order-notes"
                      placeholder="Contoh: tolong pisahkan putih dan warna"
                      disabled={isSubmitting}
                      aria-invalid={!!form.formState.errors.orderNotes}
                      {...form.register("orderNotes")}
                    />
                    {form.formState.errors.orderNotes ? (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.orderNotes.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-2xl"
                    onClick={handlePreviousStep}
                  >
                    <ArrowLeft className="size-4" />
                    Kembali
                  </Button>
                  <Button
                    type="button"
                    className="rounded-2xl px-4 shadow-lg shadow-sky-200/50"
                    onClick={handleNextStep}
                  >
                    Lanjut Konfirmasi
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            ) : null}

            {currentStep === 3 ? (
              <div className="space-y-6">
                <div className="rounded-[1.8rem] border border-sky-100 bg-sky-50/60 p-5">
                  <h3 className="font-medium text-slate-950">Ringkasan Customer</h3>
                  <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Nama</p>
                      <p className="font-medium text-slate-950">
                        {form.getValues("name")}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Nomor HP</p>
                      <p className="font-medium text-slate-950">
                        {formatPhone(form.getValues("phone"))}
                      </p>
                    </div>
                    {form.getValues("email") ? (
                      <div>
                        <p className="text-slate-500">Email</p>
                        <p className="font-medium text-slate-950">
                          {form.getValues("email")}
                        </p>
                      </div>
                    ) : null}
                    {form.getValues("address") ? (
                      <div>
                        <p className="text-slate-500">Alamat</p>
                        <p className="font-medium text-slate-950">
                          {form.getValues("address")}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>

                {watchedOrderNotes ? (
                  <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-sm text-slate-500">Catatan Order</p>
                    <p className="mt-2 text-sm leading-7 text-slate-700">
                      {watchedOrderNotes}
                    </p>
                  </div>
                ) : null}

                <div className="space-y-3 rounded-3xl border border-sky-100 bg-white p-5">
                  <div>
                    <h3 className="font-medium text-slate-950">Metode Pembayaran</h3>
                    <p className="mt-2 text-sm leading-7 text-slate-600">
                      Pilih apakah ingin langsung bayar lewat Midtrans Snap atau
                      bayar nanti saat laundry diproses.
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      className={`rounded-[1.4rem] border p-4 text-left transition ${
                        paymentMethod === "midtrans"
                          ? "border-sky-300 bg-sky-50 shadow-sm shadow-sky-100"
                          : "border-slate-200 bg-white"
                      }`}
                      onClick={() => setPaymentMethod("midtrans")}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                          <CreditCard className="size-4" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-950">Midtrans Snap</p>
                          <p className="text-sm text-slate-600">
                            Popup payment untuk QRIS, transfer, dan e-wallet.
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      className={`rounded-[1.4rem] border p-4 text-left transition ${
                        paymentMethod === "cash"
                          ? "border-sky-300 bg-sky-50 shadow-sm shadow-sky-100"
                          : "border-slate-200 bg-white"
                      }`}
                      onClick={() => setPaymentMethod("cash")}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                          <Banknote className="size-4" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-950">Bayar di Outlet</p>
                          <p className="text-sm text-slate-600">
                            Order masuk dulu, pembayaran diselesaikan menyusul.
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-2xl"
                    onClick={handlePreviousStep}
                  >
                    <ArrowLeft className="size-4" />
                    Kembali
                  </Button>
                  <Button
                    type="button"
                    className="rounded-2xl px-4 shadow-lg shadow-sky-200/50"
                    disabled={isSubmitting}
                    onClick={handleFinalSubmit}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Mengirim order...
                      </>
                    ) : (
                      <>
                        Kirim Order
                        <ArrowRight className="size-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
        <Card className="overflow-hidden border-slate-900/80 bg-slate-950 text-white shadow-xl shadow-sky-200/40">
          <CardHeader>
            <CardTitle>Ringkasan Order</CardTitle>
            <CardDescription className="text-slate-300">
              Total akan terhitung otomatis saat Anda memilih layanan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between rounded-[1.6rem] bg-white/5 px-4 py-3">
              <div>
                <p className="text-sm text-slate-300">Jumlah Item</p>
                <p className="text-xl font-semibold">{totalItems}</p>
              </div>
              <PhoneCall className="size-5 text-sky-300" />
            </div>

            <div className="space-y-3">
              {selectedItems.length ? (
                selectedItems.map((item) => (
                  <div
                    key={item.service.id}
                    className="flex items-start justify-between gap-4 rounded-[1.4rem] border border-white/10 bg-white/5 px-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-white">{item.service.name}</p>
                      <p className="mt-1 text-sm text-slate-300">
                        {item.quantity} kg x {formatRupiah(item.service.price_per_kg)}
                      </p>
                    </div>
                    <p className="font-medium text-sky-200">
                      {formatRupiah(item.subtotal)}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-8 text-center text-sm leading-6 text-slate-300">
                  Belum ada layanan yang dipilih.
                </div>
              )}
            </div>

            <div className="rounded-[1.8rem] bg-sky-500/10 p-5">
              <div className="mb-3 flex items-center justify-between text-sm text-slate-300">
                <span>Pembayaran</span>
                <span>{paymentMethod === "midtrans" ? "Midtrans Snap" : "Bayar di Outlet"}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-slate-300">
                <span>Subtotal</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-lg font-semibold">
                <span>Total</span>
                <span className="text-sky-200">{formatRupiah(subtotal)}</span>
              </div>
            </div>

            <p className="text-xs leading-6 text-slate-400">
              Harga akhir dapat disesuaikan outlet jika ada kebutuhan khusus atau
              item non-kg. Anda tetap bisa memantau statusnya lewat halaman tracking.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
