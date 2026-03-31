"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Power,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  deleteService,
  toggleServiceStatus,
} from "@/app/(dashboard)/services/actions";
import { ServiceForm } from "@/components/services/service-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/utils";
import type { Service } from "@/types";

function ServiceDialog({
  children,
  service,
}: {
  children: React.ReactNode;
  service?: Service;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<div />}>{children}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {service ? "Edit Service" : "Tambah Service Baru"}
          </DialogTitle>
          <DialogDescription>
            {service
              ? "Perbarui detail layanan tanpa meninggalkan halaman katalog."
              : "Tambahkan layanan baru yang siap dipakai di landing page dan POS."}
          </DialogDescription>
        </DialogHeader>
        <ServiceForm
          mode={service ? "edit" : "create"}
          initialData={service}
          onSuccess={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ServicesManager({ services }: { services: Service[] }) {
  const router = useRouter();
  const [isMutating, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const stats = useMemo(() => {
    const activeCount = services.filter((service) => service.is_active).length;
    const inactiveCount = services.length - activeCount;
    const cheapest = services.reduce<number | null>((value, service) => {
      if (value === null) return service.price_per_kg;
      return Math.min(value, service.price_per_kg);
    }, null);

    return { activeCount, inactiveCount, cheapest };
  }, [services]);

  function handleToggle(service: Service) {
    setActiveAction(`toggle:${service.id}`);
    startTransition(async () => {
      const result = await toggleServiceStatus(service.id);

      if (!result.success) {
        toast.error(result.error);
        setActiveAction(null);
        return;
      }

      toast.success(
        result.data.is_active
          ? `${service.name} diaktifkan`
          : `${service.name} dinonaktifkan`,
      );
      router.refresh();
      setActiveAction(null);
    });
  }

  function handleDelete(service: Service) {
    const confirmed = window.confirm(
      `Hapus layanan "${service.name}"? Tindakan ini tidak bisa dibatalkan.`,
    );

    if (!confirmed) {
      return;
    }

    setActiveAction(`delete:${service.id}`);
    startTransition(async () => {
      const result = await deleteService(service.id);

      if (!result.success) {
        toast.error(result.error);
        setActiveAction(null);
        return;
      }

      toast.success(`${service.name} dihapus`);
      router.refresh();
      setActiveAction(null);
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/80 bg-white/88 px-5 py-6 shadow-sm shadow-sky-100/40">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-700">
              Katalog Layanan
            </p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Kelola layanan yang tampil di POS dan halaman customer
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Fokus halaman ini adalah kecepatan operasional: ubah harga, estimasi,
              dan status aktif tanpa membuat operator kehilangan konteks.
            </p>
          </div>
          <ServiceDialog>
            <Button className="rounded-2xl">
              <Plus className="size-4" />
              Tambah Service
            </Button>
          </ServiceDialog>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[1.6rem] border border-white/80 bg-white/90 p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Service Aktif</p>
          <p className="mt-2 text-3xl font-semibold">{stats.activeCount}</p>
        </div>
        <div className="rounded-[1.6rem] border border-white/80 bg-white/90 p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Service Nonaktif</p>
          <p className="mt-2 text-3xl font-semibold">{stats.inactiveCount}</p>
        </div>
        <div className="rounded-[1.6rem] border border-white/80 bg-white/90 p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Harga Termurah</p>
          <p className="mt-2 text-3xl font-semibold">
            {stats.cheapest ? formatRupiah(stats.cheapest) : "-"}
          </p>
        </div>
      </section>

      {services.length ? (
        <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {services.map((service) => {
            const toggleBusy = isMutating && activeAction === `toggle:${service.id}`;
            const deleteBusy = isMutating && activeAction === `delete:${service.id}`;

            return (
              <div
                key={service.id}
                className="rounded-[1.8rem] border border-white/80 bg-white/92 p-5 shadow-sm shadow-sky-100/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-2xl">
                      {service.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {service.name}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {service.slug}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={service.is_active ? "default" : "outline"}
                    className="shrink-0"
                  >
                    {service.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>

                <p className="mt-4 min-h-12 text-sm leading-6 text-muted-foreground">
                  {service.description || "Belum ada deskripsi layanan."}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-[1.2rem] bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      Harga
                    </p>
                    <p className="mt-2 font-semibold text-foreground">
                      {formatRupiah(service.price_per_kg)}
                    </p>
                  </div>
                  <div className="rounded-[1.2rem] bg-slate-50 p-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      Estimasi
                    </p>
                    <p className="mt-2 font-semibold text-foreground">
                      {service.estimated_hours} jam
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-3">
                  <ServiceDialog service={service}>
                    <Button type="button" variant="outline" className="rounded-2xl">
                      <Pencil className="size-4" />
                      Edit
                    </Button>
                  </ServiceDialog>

                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-2xl"
                    disabled={toggleBusy}
                    onClick={() => handleToggle(service)}
                  >
                    {toggleBusy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Power className="size-4" />
                    )}
                    {service.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>

                  <Button
                    type="button"
                    variant="destructive"
                    className="rounded-2xl"
                    disabled={deleteBusy}
                    onClick={() => handleDelete(service)}
                  >
                    {deleteBusy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Trash2 className="size-4" />
                    )}
                    Hapus
                  </Button>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <div className="rounded-[2rem] border border-dashed border-border bg-white/80 px-6 py-16 text-center text-muted-foreground">
          <Sparkles className="mx-auto size-8 text-sky-600" />
          <p className="mt-4 text-base font-medium text-foreground">
            Belum ada service yang tersedia
          </p>
          <p className="mt-2 text-sm">
            Tambahkan layanan pertama agar halaman customer dan POS bisa dipakai.
          </p>
        </div>
      )}
    </div>
  );
}
