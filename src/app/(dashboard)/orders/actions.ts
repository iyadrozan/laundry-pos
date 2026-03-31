"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { Customer, Order, OrderItem, OrderStatus, PaymentStatus } from "@/types";

export type OrderListItem = Pick<
  Order,
  | "id"
  | "order_number"
  | "total"
  | "status"
  | "payment_status"
  | "payment_method"
  | "created_at"
  | "completed_at"
  | "picked_up_at"
  | "notes"
> & {
  customer: Pick<Customer, "id" | "name" | "phone"> | null;
  order_items: Pick<OrderItem, "id">[];
};

export type OrderDetail = Order & {
  customer: Pick<Customer, "id" | "name" | "phone" | "email" | "address"> | null;
  order_items: Pick<
    OrderItem,
    "id" | "service_name" | "quantity" | "price_per_unit" | "subtotal" | "notes"
  >[];
};

export type OrdersActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };

const orderIdSchema = z.string().uuid("ID order tidak valid");
const orderStatusSchema = z.enum([
  "pending",
  "processing",
  "ready",
  "picked_up",
  "cancelled",
] satisfies OrderStatus[]);
const paymentStatusSchema = z.enum(["unpaid", "paid"] satisfies PaymentStatus[]);

function revalidateOrderPaths() {
  revalidatePath("/orders");
  revalidatePath("/dashboard");
}

export async function getOrders(filters?: {
  search?: string;
  status?: string;
  payment?: string;
}): Promise<OrdersActionResponse<OrderListItem[]>> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        total,
        status,
        payment_status,
        payment_method,
        created_at,
        completed_at,
        picked_up_at,
        notes,
        customer:customers (
          id,
          name,
          phone
        ),
        order_items (
          id
        )
      `,
      )
      .order("created_at", { ascending: false });

    if (filters?.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    if (filters?.payment && filters.payment !== "all") {
      query = query.eq("payment_status", filters.payment);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    const normalizedSearch = filters?.search?.trim().toLowerCase();
    const orders = ((data ?? []) as unknown[]).map((order) => {
      const typedOrder = order as OrderListItem & {
        customer?: OrderListItem["customer"] | OrderListItem["customer"][];
      };

      return {
        ...typedOrder,
        customer: Array.isArray(typedOrder.customer)
          ? (typedOrder.customer[0] ?? null)
          : (typedOrder.customer ?? null),
      };
    }) as OrderListItem[];
    const filteredOrders = normalizedSearch
      ? orders.filter((order) => {
          const customerName = order.customer?.name?.toLowerCase() ?? "";
          return (
            order.order_number.toLowerCase().includes(normalizedSearch) ||
            customerName.includes(normalizedSearch)
          );
        })
      : orders;

    return {
      success: true,
      data: filteredOrders,
    };
  } catch (error) {
    console.error("Error fetching orders:", error);
    return {
      success: false,
      error: "Gagal mengambil data order",
    };
  }
}

export async function getOrder(
  id: string,
): Promise<OrdersActionResponse<OrderDetail>> {
  const parsedId = orderIdSchema.safeParse(id);

  if (!parsedId.success) {
    return {
      success: false,
      error: parsedId.error.issues[0]?.message ?? "ID order tidak valid",
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
        *,
        customer:customers (
          id,
          name,
          phone,
          email,
          address
        ),
        order_items (
          id,
          service_name,
          quantity,
          price_per_unit,
          subtotal,
          notes
        )
      `,
      )
      .eq("id", parsedId.data)
      .single();

    if (error) {
      throw error;
    }

    return {
      success: true,
      data: data as OrderDetail,
    };
  } catch (error) {
    console.error("Error fetching order detail:", error);
    return {
      success: false,
      error: "Gagal mengambil detail order",
    };
  }
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<OrdersActionResponse<{ id: string; status: OrderStatus }>> {
  const parsedId = orderIdSchema.safeParse(id);
  const parsedStatus = orderStatusSchema.safeParse(status);

  if (!parsedId.success || !parsedStatus.success) {
    return {
      success: false,
      error: "Data update status tidak valid",
    };
  }

  try {
    const supabase = await createClient();
    const { data: currentOrder, error: currentOrderError } = await supabase
      .from("orders")
      .select("id, status, customer_id, total, completed_at, picked_up_at")
      .eq("id", parsedId.data)
      .single();

    if (currentOrderError) {
      throw currentOrderError;
    }

    if (
      currentOrder.status === "picked_up" ||
      currentOrder.status === "cancelled"
    ) {
      return {
        success: false,
        error: "Order yang sudah picked up atau cancelled tidak bisa diupdate",
      };
    }

    const nextStatus = parsedStatus.data;
    const updatePayload: Partial<Order> = {
      status: nextStatus,
    };

    if (nextStatus === "processing") {
      updatePayload.completed_at = null;
      updatePayload.picked_up_at = null;
    }

    if (nextStatus === "ready" && !currentOrder.completed_at) {
      updatePayload.completed_at = new Date().toISOString();
    }

    if (nextStatus === "picked_up" && !currentOrder.picked_up_at) {
      updatePayload.picked_up_at = new Date().toISOString();
    }

    if (nextStatus === "cancelled") {
      const { data: customer, error: customerError } = await supabase
        .from("customers")
        .select("total_orders, total_spent")
        .eq("id", currentOrder.customer_id)
        .single();

      if (customerError) {
        throw customerError;
      }

      const { error: customerUpdateError } = await supabase
        .from("customers")
        .update({
          total_orders: Math.max(0, (customer.total_orders ?? 0) - 1),
          total_spent: Math.max(0, (customer.total_spent ?? 0) - currentOrder.total),
        })
        .eq("id", currentOrder.customer_id);

      if (customerUpdateError) {
        throw customerUpdateError;
      }
    }

    const { error } = await supabase
      .from("orders")
      .update(updatePayload)
      .eq("id", parsedId.data);

    if (error) {
      throw error;
    }

    revalidateOrderPaths();

    return {
      success: true,
      data: {
        id: parsedId.data,
        status: parsedStatus.data,
      },
    };
  } catch (error) {
    console.error("Error updating order status:", error);
    return {
      success: false,
      error: "Gagal mengupdate status order",
    };
  }
}

export async function updateOrderPaymentStatus(
  id: string,
  paymentStatus: PaymentStatus,
): Promise<OrdersActionResponse<{ id: string; paymentStatus: PaymentStatus }>> {
  const parsedId = orderIdSchema.safeParse(id);
  const parsedPayment = paymentStatusSchema.safeParse(paymentStatus);

  if (!parsedId.success || !parsedPayment.success) {
    return {
      success: false,
      error: "Data update pembayaran tidak valid",
    };
  }

  try {
    const supabase = await createClient();
    const { data: currentOrder, error: currentOrderError } = await supabase
      .from("orders")
      .select("status")
      .eq("id", parsedId.data)
      .single();

    if (currentOrderError) {
      throw currentOrderError;
    }

    if (
      currentOrder.status === "picked_up" ||
      currentOrder.status === "cancelled"
    ) {
      return {
        success: false,
        error: "Status pembayaran order terminal tidak bisa diupdate",
      };
    }

    const { error } = await supabase
      .from("orders")
      .update({
        payment_status: parsedPayment.data,
      })
      .eq("id", parsedId.data);

    if (error) {
      throw error;
    }

    revalidateOrderPaths();

    return {
      success: true,
      data: {
        id: parsedId.data,
        paymentStatus: parsedPayment.data,
      },
    };
  } catch (error) {
    console.error("Error updating payment status:", error);
    return {
      success: false,
      error: "Gagal mengupdate status pembayaran",
    };
  }
}
