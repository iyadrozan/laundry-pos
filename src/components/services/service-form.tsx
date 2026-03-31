"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import {
  createService,
  updateService,
  type ServiceActionResponse,
} from "@/app/(dashboard)/services/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/utils";
import { serviceSchema } from "@/lib/validations/service";
import type { Service } from "@/types";

const suggestedEmojis = ["🧺", "👔", "🧼", "✨", "👕", "🛏️", "🧥", "🫧"];

const serviceFormSchema = z.object({
  name: serviceSchema.shape.name,
  slug: serviceSchema.shape.slug,
  description: serviceSchema.shape.description,
  price_per_kg: serviceSchema.shape.price_per_kg,
  estimated_hours: serviceSchema.shape.estimated_hours,
  icon: serviceSchema.shape.icon,
  is_active: z.boolean(),
});

type ServiceFormValues = z.infer<typeof serviceFormSchema>;

type ServiceFormProps = {
  mode?: "create" | "edit";
  initialData?: Partial<Service> | null;
  onSuccess?: (service: Service) => void;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseCurrency(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function getErrorMessage<T>(response: ServiceActionResponse<T>) {
  return response.success ? null : response.error;
}

export function ServiceForm({
  mode = "create",
  initialData,
  onSuccess,
}: ServiceFormProps) {
  const [isPending, startTransition] = useTransition();
  const [slugEdited, setSlugEdited] = useState(Boolean(initialData?.slug));

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: initialData?.name ?? "",
      slug: initialData?.slug ?? "",
      description: initialData?.description ?? "",
      price_per_kg: initialData?.price_per_kg ?? 0,
      estimated_hours: initialData?.estimated_hours ?? 1,
      icon: initialData?.icon ?? "🧺",
      is_active: initialData?.is_active ?? true,
    },
  });

  const watchedName = useWatch({
    control: form.control,
    name: "name",
  });
  const selectedIcon = useWatch({
    control: form.control,
    name: "icon",
  });

  useEffect(() => {
    if (slugEdited) {
      return;
    }

    form.setValue("slug", slugify(watchedName), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [form, slugEdited, watchedName]);

  const handleSubmit = (values: ServiceFormValues) => {
    startTransition(async () => {
      const payload: ServiceFormValues = {
        ...values,
        description: values.description?.trim() || undefined,
        slug: slugify(values.slug),
      };

      const response =
        mode === "edit" && initialData?.id
          ? await updateService(initialData.id, payload)
          : await createService(payload);

      const errorMessage = getErrorMessage(response);

      if (errorMessage) {
        toast.error(errorMessage);
        return;
      }

      toast.success(
        mode === "edit"
          ? "Service berhasil diperbarui"
          : "Service berhasil ditambahkan",
      );

      if (!response.success) {
        return;
      }

      onSuccess?.(response.data);

      if (mode === "create") {
        form.reset({
          name: "",
          slug: "",
          description: "",
          price_per_kg: 0,
          estimated_hours: 1,
          icon: "🧺",
          is_active: true,
        });
        setSlugEdited(false);
      }
    });
  };

  return (
    <form className="space-y-5" onSubmit={form.handleSubmit(handleSubmit)}>
      <div className="space-y-2">
        <Label htmlFor="service-name">Nama Layanan</Label>
        <Input
          id="service-name"
          placeholder="Contoh: Cuci Kering Express"
          disabled={isPending}
          aria-invalid={!!form.formState.errors.name}
          {...form.register("name")}
        />
        {form.formState.errors.name ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-2">
          <Label htmlFor="service-slug">Slug</Label>
          <Input
            id="service-slug"
            placeholder="cuci-kering-express"
            disabled={isPending}
            aria-invalid={!!form.formState.errors.slug}
            {...form.register("slug", {
              onChange: (event) => {
                setSlugEdited(true);
                form.setValue("slug", slugify(event.target.value), {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              },
            })}
          />
          <p className="text-xs text-muted-foreground">
            Slug akan dibuat otomatis dari nama, tapi masih bisa Anda ubah.
          </p>
          {form.formState.errors.slug ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.slug.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="service-hours">Estimasi Jam</Label>
          <Controller
            control={form.control}
            name="estimated_hours"
            render={({ field }) => (
              <Input
                id="service-hours"
                type="number"
                min={1}
                disabled={isPending}
                aria-invalid={!!form.formState.errors.estimated_hours}
                value={field.value || ""}
                onChange={(event) => {
                  field.onChange(Number(event.target.value || 0));
                }}
              />
            )}
          />
          {form.formState.errors.estimated_hours ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.estimated_hours.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="service-description">Deskripsi</Label>
        <Textarea
          id="service-description"
          placeholder="Jelaskan layanan laundry ini secara singkat"
          disabled={isPending}
          aria-invalid={!!form.formState.errors.description}
          {...form.register("description")}
        />
        {form.formState.errors.description ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.description.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <div className="space-y-2">
          <Label htmlFor="service-price">Harga per Kg</Label>
          <Controller
            control={form.control}
            name="price_per_kg"
            render={({ field }) => (
              <Input
                id="service-price"
                inputMode="numeric"
                placeholder="Rp 0"
                disabled={isPending}
                aria-invalid={!!form.formState.errors.price_per_kg}
                value={field.value > 0 ? formatRupiah(field.value) : ""}
                onChange={(event) => {
                  field.onChange(parseCurrency(event.target.value));
                }}
              />
            )}
          />
          {form.formState.errors.price_per_kg ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.price_per_kg.message}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Masukkan angka, form akan menampilkan format Rupiah.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="service-icon">Icon Emoji</Label>
          <Input
            id="service-icon"
            maxLength={8}
            placeholder="🧺"
            disabled={isPending}
            aria-invalid={!!form.formState.errors.icon}
            {...form.register("icon")}
          />
          {form.formState.errors.icon ? (
            <p className="text-sm text-destructive">
              {form.formState.errors.icon.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Pilih Emoji Cepat</Label>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {suggestedEmojis.map((emoji) => {
            const active = selectedIcon === emoji;

            return (
              <Button
                key={emoji}
                type="button"
                variant={active ? "default" : "outline"}
                className="h-11 text-xl"
                disabled={isPending}
                onClick={() =>
                  form.setValue("icon", emoji, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
              >
                {emoji}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/40 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-foreground">Status layanan</p>
          <p className="text-xs text-muted-foreground">
            Nonaktifkan jika layanan sementara tidak tersedia.
          </p>
        </div>
        <Controller
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <Switch
              checked={field.value}
              disabled={isPending}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="submit"
          className="h-10 min-w-36"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              {mode === "edit" ? "Simpan Perubahan" : "Tambah Service"}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
