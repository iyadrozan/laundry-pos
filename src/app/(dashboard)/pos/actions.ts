"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { generateOrderNumber } from "@/lib/utils";
import type { Order, PaymentMethod } from "@/types";

const posOrderItemSchema = z.object({
  service: z.object({
    id: z.string().uuid("Service tidak valid"),
    name: z.string(),
    price_per_kg: z.number(),
  }),
  quantity: z.number().min(1, "Quantity minimal 1"),
  notes: z.string().optional(),
  subtotal: z.number().min(0),
});

const createPosOrderSchema = z.object({
  customerId: z.string().uuid("Customer wajib dipilih"),
  items: z.array(posOrderItemSchema).min(1, "Cart masih kosong"),
  discount: z.number().min(0),
  notes: z.string().optional(),
  paymentMethod: z.enum(["cash", "transfer", "midtrans"] satisfies PaymentMethod[]),
});

export type CreatePosOrderInput = z.infer<typeof createPosOrderSchema>;

export type CreatePosOrderResponse =
  | { success: true; data: Order }
  | { success: false; error: string };

function revalidateOrderPaths() {
  revalidatePath("/pos");
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/customers");
}

export async function createPosOrder(
  input: CreatePosOrderInput,
): Promise<CreatePosOrderResponse> {
  const parsed = createPosOrderSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data order tidak valid",
    };
  }

  const supabase = await createClient();
  const payload = parsed.data;
  const subtotal = payload.items.reduce((total, item) => total + item.subtotal, 0);
  const total = Math.max(0, subtotal - payload.discount);

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      order_number: generateOrderNumber(),
      customer_id: payload.customerId,
      order_type: "walk_in",
      status: "pending",
      payment_status: payload.paymentMethod === "cash" ? "paid" : "unpaid",
      payment_method: payload.paymentMethod,
      subtotal,
      discount: payload.discount,
      total,
      notes: payload.notes?.trim() || null,
    })
    .select()
    .single();

  if (orderError) {
    return {
      success: false,
      error: orderError.message,
    };
  }

  const orderItems = payload.items.map((item) => ({
    order_id: order.id,
    service_id: item.service.id,
    service_name: item.service.name,
    quantity: item.quantity,
    price_per_unit: item.service.price_per_kg,
    subtotal: item.subtotal,
    notes: item.notes?.trim() || null,
  }));

  const { error: orderItemsError } = await supabase
    .from("order_items")
    .insert(orderItems);

  if (orderItemsError) {
    return {
      success: false,
      error: orderItemsError.message,
    };
  }

  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .select("total_orders, total_spent")
    .eq("id", payload.customerId)
    .single();

  if (customerError) {
    return {
      success: false,
      error: customerError.message,
    };
  }

  const { error: customerUpdateError } = await supabase
    .from("customers")
    .update({
      total_orders: (customer.total_orders ?? 0) + 1,
      total_spent: (customer.total_spent ?? 0) + total,
    })
    .eq("id", payload.customerId);

  if (customerUpdateError) {
    return {
      success: false,
      error: customerUpdateError.message,
    };
  }

  revalidateOrderPaths();

  return {
    success: true,
    data: order as Order,
  };
}
