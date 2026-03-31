import {
  Activity,
  Clock3,
  PackageCheck,
  ReceiptText,
  Users,
  Wallet,
} from "lucide-react";

import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  formatDate,
  formatDateTime,
  formatRupiah,
  getStatusColor,
  getStatusLabel,
} from "@/lib/utils";

type RecentOrder = {
  id: string;
  order_number: string;
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
  customer: {
    name: string;
    phone: string;
  } | null;
};

function startOfDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

async function getDashboardData() {
  const supabase = createAdminClient();
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const sevenDaysAgo = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));

  const [
    totalOrdersTodayResult,
    processingOrdersResult,
    readyOrdersResult,
    paidOrdersTodayResult,
    paidOrdersSevenDaysResult,
    recentOrdersResult,
    totalCustomersResult,
    paidOrdersAllTimeResult,
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .gte("created_at", todayStart.toISOString())
      .lt("created_at", todayEnd.toISOString()),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "processing"),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "ready"),
    supabase
      .from("orders")
      .select("total, created_at")
      .eq("payment_status", "paid")
      .gte("created_at", todayStart.toISOString())
      .lt("created_at", todayEnd.toISOString()),
    supabase
      .from("orders")
      .select("total, created_at")
      .eq("payment_status", "paid")
      .gte("created_at", sevenDaysAgo.toISOString()),
    supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        total,
        status,
        payment_status,
        created_at,
        customer:customers (
          name,
          phone
        )
      `,
      )
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("customers").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("total").eq("payment_status", "paid"),
  ]);

  const paidOrdersToday = paidOrdersTodayResult.data ?? [];
  const paidOrdersSevenDays = paidOrdersSevenDaysResult.data ?? [];
  const paidOrdersAllTime = paidOrdersAllTimeResult.data ?? [];

  const revenueToday = paidOrdersToday.reduce(
    (sum, order) => sum + Number(order.total ?? 0),
    0,
  );
  const totalRevenueAllTime = paidOrdersAllTime.reduce(
    (sum, order) => sum + Number(order.total ?? 0),
    0,
  );

  const revenueByDay = new Map<string, number>();
  for (let i = 0; i < 7; i += 1) {
    const date = new Date(
      sevenDaysAgo.getFullYear(),
      sevenDaysAgo.getMonth(),
      sevenDaysAgo.getDate() + i,
    );
    const key = date.toISOString().slice(0, 10);
    revenueByDay.set(key, 0);
  }

  for (const order of paidOrdersSevenDays) {
    const key = new Date(order.created_at).toISOString().slice(0, 10);
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + Number(order.total ?? 0));
  }

  const revenueChartData = Array.from(revenueByDay.entries()).map(([key, value]) => ({
    date: formatDate(key),
    label: new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
    }).format(new Date(key)),
    revenue: value,
  }));

  const recentOrders = ((recentOrdersResult.data ?? []) as unknown[]).map((order) => {
    const typedOrder = order as RecentOrder & {
      customer?: RecentOrder["customer"] | RecentOrder["customer"][];
    };

    return {
      ...typedOrder,
      customer: Array.isArray(typedOrder.customer)
        ? (typedOrder.customer[0] ?? null)
        : (typedOrder.customer ?? null),
    };
  });

  return {
    stats: {
      totalOrdersToday: totalOrdersTodayResult.count ?? 0,
      revenueToday,
      processingOrders: processingOrdersResult.count ?? 0,
      readyOrders: readyOrdersResult.count ?? 0,
      totalCustomers: totalCustomersResult.count ?? 0,
      totalRevenueAllTime,
    },
    revenueChartData,
    recentOrders,
  };
}

const primaryStats = [
  {
    key: "totalOrdersToday",
    label: "Total Orders Hari Ini",
    icon: ReceiptText,
  },
  {
    key: "revenueToday",
    label: "Revenue Hari Ini",
    icon: Wallet,
  },
  {
    key: "processingOrders",
    label: "Sedang Diproses",
    icon: Clock3,
  },
  {
    key: "readyOrders",
    label: "Siap Diambil",
    icon: PackageCheck,
  },
] as const;

const quickStats = [
  {
    key: "totalCustomers",
    label: "Total Customers",
    icon: Users,
  },
  {
    key: "totalRevenueAllTime",
    label: "Total Revenue All Time",
    icon: Activity,
  },
] as const;

export default async function DashboardPage() {
  const { stats, revenueChartData, recentOrders } = await getDashboardData();

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/80 bg-[linear-gradient(135deg,_rgba(255,255,255,0.94)_0%,_rgba(239,246,255,0.96)_100%)] px-5 py-6 shadow-sm shadow-sky-100/60 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-700">
              Ringkasan Operasional
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
              Semua aktivitas laundry dalam satu tempat.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Pantau order masuk, revenue, dan progres produksi harian tanpa
              berpindah halaman.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-auto">
            <div className="rounded-[1.4rem] bg-white/85 p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Hari ini
              </p>
              <p className="mt-2 text-lg font-semibold">
                {stats.totalOrdersToday.toLocaleString("id-ID")} order
              </p>
            </div>
            <div className="rounded-[1.4rem] bg-slate-950 p-4 text-white shadow-sm">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                Revenue
              </p>
              <p className="mt-2 text-lg font-semibold">
                {formatRupiah(stats.revenueToday)}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {primaryStats.map((item) => {
          const Icon = item.icon;
          const rawValue = stats[item.key];
          const value =
            item.key.toLowerCase().includes("revenue")
              ? formatRupiah(rawValue)
              : rawValue.toLocaleString("id-ID");

          return (
            <Card
              key={item.key}
              className="overflow-hidden border-white/80 bg-white/90 shadow-sm shadow-sky-100/40"
            >
              <CardContent className="flex items-start justify-between gap-4 p-5">
                <div>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
                    {value}
                  </p>
                </div>
                <div className="flex size-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                  <Icon className="size-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,0.9fr)]">
        <Card className="overflow-hidden border-white/80 bg-white/90 shadow-sm shadow-sky-100/40">
          <CardHeader className="space-y-1">
            <CardTitle className="text-base font-semibold">
              Revenue 7 Hari Terakhir
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Revenue dihitung dari order dengan status pembayaran lunas.
            </p>
          </CardHeader>
          <CardContent>
            <RevenueChart data={revenueChartData} />
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-white/80 bg-white/90 shadow-sm shadow-sky-100/40">
          <CardHeader className="space-y-1">
            <CardTitle className="text-base font-semibold">Quick Stats</CardTitle>
            <p className="text-sm text-muted-foreground">
              Ringkasan performa bisnis secara keseluruhan.
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            {quickStats.map((item) => {
              const Icon = item.icon;
              const rawValue = stats[item.key];
              const value =
                item.key.toLowerCase().includes("revenue")
                  ? formatRupiah(rawValue)
                  : rawValue.toLocaleString("id-ID");

              return (
                <div key={item.key} className="rounded-[1.4rem] border border-border/70 bg-muted/50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-sm">
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{item.label}</p>
                      <p className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                        {value}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </section>

      <section>
        <Card className="overflow-hidden border-white/80 bg-white/90 shadow-sm shadow-sky-100/40">
          <CardHeader className="space-y-1">
            <CardTitle className="text-base font-semibold">5 Order Terbaru</CardTitle>
            <p className="text-sm text-muted-foreground">
              Order terbaru untuk pemantauan cepat dari dashboard.
            </p>
          </CardHeader>
          <CardContent>
            {recentOrders.length ? (
              <>
                <div className="space-y-3 md:hidden">
                  {recentOrders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-[1.5rem] border border-border/70 bg-slate-50/80 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-foreground">{order.order_number}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {order.customer?.name ?? "Customer umum"}
                          </p>
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {formatRupiah(order.total)}
                        </p>
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">
                        {formatDateTime(order.created_at)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge className={getStatusColor(order.status)}>
                          {getStatusLabel(order.status)}
                        </Badge>
                        <Badge className={getStatusColor(order.payment_status)}>
                          {getStatusLabel(order.payment_status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="min-w-full divide-y divide-border text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground">
                        <th className="pb-3 pr-4 font-medium">Order</th>
                        <th className="pb-3 pr-4 font-medium">Customer</th>
                        <th className="pb-3 pr-4 font-medium">Waktu</th>
                        <th className="pb-3 pr-4 font-medium">Total</th>
                        <th className="pb-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/80">
                      {recentOrders.map((order) => (
                        <tr key={order.id} className="align-top">
                          <td className="py-4 pr-4">
                            <p className="font-medium text-foreground">{order.order_number}</p>
                          </td>
                          <td className="py-4 pr-4">
                            <p className="font-medium text-foreground">
                              {order.customer?.name ?? "Customer umum"}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {order.customer?.phone ?? "-"}
                            </p>
                          </td>
                          <td className="py-4 pr-4 text-muted-foreground">
                            {formatDateTime(order.created_at)}
                          </td>
                          <td className="py-4 pr-4 font-medium text-foreground">
                            {formatRupiah(order.total)}
                          </td>
                          <td className="py-4">
                            <div className="flex flex-wrap gap-2">
                              <Badge className={getStatusColor(order.status)}>
                                {getStatusLabel(order.status)}
                              </Badge>
                              <Badge className={getStatusColor(order.payment_status)}>
                                {getStatusLabel(order.payment_status)}
                              </Badge>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                Belum ada order terbaru untuk ditampilkan.
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
