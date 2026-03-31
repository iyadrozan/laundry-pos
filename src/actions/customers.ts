"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  customerSchema,
  normalizeIndonesianPhoneNumber,
  updateCustomerSchema,
  type CustomerInput,
} from "@/lib/validations/customer";
import type { Customer, Order } from "@/types";

export type CustomerOrderHistory = Pick<
  Order,
  | "id"
  | "order_number"
  | "status"
  | "payment_status"
  | "payment_method"
  | "total"
  | "created_at"
  | "estimated_done_at"
  | "completed_at"
  | "picked_up_at"
  | "notes"
>;

export type CustomerWithOrders = Customer & {
  orders: (CustomerOrderHistory & {
    order_items: {
      service_name: string;
      quantity: number;
      subtotal: number;
    }[];
    payments: {
      status: "pending" | "success" | "failed" | "expired";
      payment_method: string;
      created_at: string;
    }[];
  })[];
};

export type ActionResponse<T = unknown> =
  | {
      success: true;
      data?: T;
    }
  | {
      success: false;
      error: string;
    };

function revalidateCustomerPaths() {
  revalidatePath("/dashboard/customers");
}

export async function getCustomers(
  search?: string,
): Promise<ActionResponse<Customer[]>> {
  try {
    const supabase = await createClient();
    const normalizedSearch = search?.trim();

    let query = supabase
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });

    if (normalizedSearch) {
      const normalizedPhone = normalizeIndonesianPhoneNumber(normalizedSearch);
      query = query.or(
        `name.ilike.%${normalizedSearch}%,phone.ilike.%${normalizedPhone || normalizedSearch}%`,
      );
    }

    const { data, error } = await query;

    if (error) throw error;

    return { success: true, data: (data ?? []) as Customer[] };
  } catch (error) {
    console.error("Error fetching customers:", error);
    return {
      success: false,
      error: "Gagal mengambil data customer",
    };
  }
}

export async function getCustomer(
  id: string,
): Promise<ActionResponse<CustomerWithOrders>> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("customers")
      .select(
        `
        *,
        orders (
          id,
          order_number,
          status,
          payment_status,
          payment_method,
          total,
          estimated_done_at,
          completed_at,
          picked_up_at,
          notes,
          created_at
        )
      `,
      )
      .eq("id", id)
      .single();

    if (error) throw error;

    return { success: true, data: data as CustomerWithOrders };
  } catch (error) {
    console.error("Error fetching customer:", error);
    return {
      success: false,
      error: "Customer tidak ditemukan",
    };
  }
}

export async function searchCustomers(
  query: string,
): Promise<ActionResponse<Customer[]>> {
  try {
    const supabase = await createClient();
    const normalizedQuery = query.trim();

    if (!normalizedQuery) {
      return { success: true, data: [] };
    }

    const normalizedPhone = normalizeIndonesianPhoneNumber(normalizedQuery);

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .or(
        `name.ilike.%${normalizedQuery}%,phone.ilike.%${normalizedPhone || normalizedQuery}%`,
      )
      .limit(10);

    if (error) throw error;

    return { success: true, data: data ?? [] };
  } catch (error) {
    console.error("Error searching customers:", error);
    return {
      success: false,
      error: "Gagal mencari customer",
    };
  }
}

export async function createCustomer(
  input: CustomerInput,
): Promise<ActionResponse<Customer>> {
  try {
    const validated = customerSchema.safeParse(input);

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message ?? "Data customer tidak valid",
      };
    }

    const supabase = await createClient();

    const { data: existing, error: existingError } = await supabase
      .from("customers")
      .select("id")
      .eq("phone", validated.data.phone)
      .maybeSingle();

    if (existingError) throw existingError;

    if (existing) {
      return {
        success: false,
        error: "Nomor HP sudah terdaftar",
      };
    }

    const { data, error } = await supabase
      .from("customers")
      .insert(validated.data)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: "Nomor HP sudah terdaftar",
        };
      }

      throw error;
    }

    revalidateCustomerPaths();

    return { success: true, data: data as Customer };
  } catch (error) {
    console.error("Error creating customer:", error);
    return {
      success: false,
      error: "Gagal membuat customer baru",
    };
  }
}

export async function updateCustomer(
  id: string,
  input: Partial<CustomerInput>,
): Promise<ActionResponse<Customer>> {
  try {
    const validated = updateCustomerSchema.safeParse(input);

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message ?? "Data customer tidak valid",
      };
    }

    const supabase = await createClient();

    if (validated.data.phone) {
      const { data: existing, error: existingError } = await supabase
        .from("customers")
        .select("id")
        .eq("phone", validated.data.phone)
        .neq("id", id)
        .maybeSingle();

      if (existingError) throw existingError;

      if (existing) {
        return {
          success: false,
          error: "Nomor HP sudah digunakan customer lain",
        };
      }
    }

    const { data, error } = await supabase
      .from("customers")
      .update(validated.data)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: "Nomor HP sudah digunakan customer lain",
        };
      }

      throw error;
    }

    revalidateCustomerPaths();

    return { success: true, data: data as Customer };
  } catch (error) {
    console.error("Error updating customer:", error);
    return {
      success: false,
      error: "Gagal mengupdate customer",
    };
  }
}

export async function deleteCustomer(
  id: string,
): Promise<ActionResponse<{ id: string }>> {
  try {
    const supabase = await createClient();

    const { count, error: countError } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("customer_id", id);

    if (countError) throw countError;

    if (count && count > 0) {
      return {
        success: false,
        error: `Customer memiliki ${count} order dan tidak bisa dihapus.`,
      };
    }

    const { error } = await supabase.from("customers").delete().eq("id", id);

    if (error) throw error;

    revalidateCustomerPaths();

    return { success: true, data: { id } };
  } catch (error) {
    console.error("Error deleting customer:", error);
    return {
      success: false,
      error: "Gagal menghapus customer",
    };
  }
}

export async function getCustomerByPhone(
  phone: string,
): Promise<ActionResponse<CustomerWithOrders>> {
  try {
    const supabase = createAdminClient();
    const normalizedPhone = normalizeIndonesianPhoneNumber(phone);

    const { data, error } = await supabase
      .from("customers")
      .select(
        `
        *,
        orders (
          id,
          order_number,
          status,
          payment_status,
          payment_method,
          total,
          estimated_done_at,
          completed_at,
          picked_up_at,
          notes,
          created_at,
          order_items (
            service_name,
            quantity,
            subtotal
          ),
          payments (
            status,
            payment_method,
            created_at
          )
        )
      `,
      )
      .eq("phone", normalizedPhone)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return {
          success: false,
          error: "Nomor HP tidak ditemukan",
        };
      }

      throw error;
    }

    return { success: true, data: data as CustomerWithOrders };
  } catch (error) {
    console.error("Error fetching customer by phone:", error);
    return {
      success: false,
      error: "Gagal mencari data customer",
    };
  }
}
