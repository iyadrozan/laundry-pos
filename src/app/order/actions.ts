"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  customerSchema,
  normalizeIndonesianPhoneNumber,
} from "@/lib/validations/customer";
import { calculateEstimatedDone, generateOrderNumber } from "@/lib/utils";
import type { PaymentMethod } from "@/types";

const publicOrderItemSchema = z.object({
  serviceId: z.string().uuid("Layanan tidak valid"),
  quantity: z.number().min(1, "Quantity minimal 1"),
});

const publicOrderSchema = z.object({
  items: z.array(publicOrderItemSchema).min(1, "Pilih minimal satu layanan"),
  customer: customerSchema,
  orderNotes: z.string().optional(),
  paymentMethod: z.enum(["cash", "midtrans"] satisfies PaymentMethod[]),
});

export type PublicOrderInput = z.infer<typeof publicOrderSchema>;

export async function findExistingCustomerByPhone(phone: string) {
  const normalizedPhone = normalizeIndonesianPhoneNumber(phone);

  if (!normalizedPhone) {
    return {
      success: false as const,
      error: "Nomor HP belum valid",
    };
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (error) {
    return {
      success: false as const,
      error: "Gagal mencari customer",
    };
  }

  return {
    success: true as const,
    data: data ?? null,
  };
}

export async function createPublicOrder(input: PublicOrderInput) {
  const parsed = publicOrderSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Data order tidak valid",
    };
  }

  const supabase = createAdminClient();
  const payload = parsed.data;

  const serviceIds = payload.items.map((item) => item.serviceId);
  const { data: services, error: servicesError } = await supabase
    .from("services")
    .select("*")
    .in("id", serviceIds);

  if (servicesError || !services?.length) {
    return {
      success: false as const,
      error: "Layanan tidak ditemukan",
    };
  }

  const serviceMap = new Map(services.map((service) => [service.id, service]));
  const subtotal = payload.items.reduce((total, item) => {
    const service = serviceMap.get(item.serviceId);
    return total + (service?.price_per_kg ?? 0) * item.quantity;
  }, 0);
  const maxEstimatedHours = payload.items.reduce((hours, item) => {
    const service = serviceMap.get(item.serviceId);
    return Math.max(hours, service?.estimated_hours ?? 0);
  }, 0);

  const normalizedPhone = payload.customer.phone;
  const { data: existingCustomer, error: existingCustomerError } = await supabase
    .from("customers")
    .select("*")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (existingCustomerError) {
    return {
      success: false as const,
      error: "Gagal memverifikasi customer",
    };
  }

  let customerId = existingCustomer?.id;

  if (existingCustomer) {
    const { error: updateCustomerError } = await supabase
      .from("customers")
      .update({
        name: payload.customer.name,
        email: payload.customer.email || null,
        address: payload.customer.address || null,
        notes: payload.customer.notes || null,
      })
      .eq("id", existingCustomer.id);

    if (updateCustomerError) {
      console.error("Error updating public-order customer:", updateCustomerError);
      return {
        success: false as const,
        error: "Gagal memperbarui data customer",
      };
    }
  } else {
    const { data: createdCustomer, error: createCustomerError } = await supabase
      .from("customers")
      .insert({
        name: payload.customer.name,
        phone: normalizedPhone,
        email: payload.customer.email || null,
        address: payload.customer.address || null,
        notes: payload.customer.notes || null,
        total_orders: 0,
        total_spent: 0,
      })
      .select()
      .single();

    if (createCustomerError || !createdCustomer) {
      console.error("Error creating public-order customer:", createCustomerError);
      return {
        success: false as const,
        error: "Gagal membuat customer baru",
      };
    }

    customerId = createdCustomer.id;
  }

  if (!customerId) {
    return {
      success: false as const,
      error: "Customer tidak valid",
    };
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      order_number: generateOrderNumber(),
      customer_id: customerId,
      order_type: "online",
      status: "pending",
      payment_status: "unpaid",
      payment_method: payload.paymentMethod,
      subtotal,
      discount: 0,
      total: subtotal,
      notes: payload.orderNotes?.trim() || null,
      estimated_done_at: calculateEstimatedDone(maxEstimatedHours || 1).toISOString(),
    })
    .select()
    .single();

  if (orderError || !order) {
    console.error(
      "Error creating public order:",
      JSON.stringify({
        payload: {
          customerId,
          paymentMethod: payload.paymentMethod,
          subtotal,
        },
        message: orderError?.message,
        details: orderError?.details,
        hint: orderError?.hint,
        code: orderError?.code,
      }),
    );
    return {
      success: false as const,
      error: "Gagal membuat order",
    };
  }

  const orderItems = payload.items.map((item) => {
    const service = serviceMap.get(item.serviceId)!;
    return {
      order_id: order.id,
      service_id: service.id,
      service_name: service.name,
      quantity: item.quantity,
      price_per_unit: service.price_per_kg,
      subtotal: service.price_per_kg * item.quantity,
      notes: null,
    };
  });

  const { error: orderItemsError } = await supabase
    .from("order_items")
    .insert(orderItems);

  if (orderItemsError) {
    console.error("Error creating public order items:", orderItemsError);
    return {
      success: false as const,
      error: "Gagal menyimpan item order",
    };
  }

  const baseStats = existingCustomer ?? { total_orders: 0, total_spent: 0 };
  const { error: customerStatsError } = await supabase
    .from("customers")
    .update({
      total_orders: (baseStats.total_orders ?? 0) + 1,
      total_spent: (baseStats.total_spent ?? 0) + subtotal,
    })
    .eq("id", customerId);

  if (customerStatsError) {
    console.error("Error updating public-order customer stats:", customerStatsError);
    return {
      success: false as const,
      error: "Gagal memperbarui statistik customer",
    };
  }

  revalidatePath("/track-order");
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/customers");

  return {
    success: true as const,
    data: {
      orderId: order.id,
      orderNumber: order.order_number,
      phone: normalizedPhone,
    },
  };
}
