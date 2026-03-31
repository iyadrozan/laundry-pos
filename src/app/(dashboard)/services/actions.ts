"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { serviceSchema, type ServiceSchema } from "@/lib/validations/service";
import type { Service } from "@/types";

const serviceIdSchema = z.string().uuid("ID service tidak valid");

const serviceUpdateSchema = serviceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "Minimal satu field harus diupdate",
  },
);

type ServiceActionSuccess<T> = {
  success: true;
  data: T;
};

type ServiceActionError = {
  success: false;
  error: string;
};

export type ServiceActionResponse<T> =
  | ServiceActionSuccess<T>
  | ServiceActionError;

function getValidationError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Data service tidak valid";
}

function revalidateServicePaths() {
  revalidatePath("/services");
  revalidatePath("/dashboard");
}

export async function getServices(): Promise<ServiceActionResponse<Service[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  return {
    success: true,
    data: (data ?? []) as Service[],
  };
}

export async function getService(
  id: string,
): Promise<ServiceActionResponse<Service>> {
  const parsedId = serviceIdSchema.safeParse(id);

  if (!parsedId.success) {
    return {
      success: false,
      error: getValidationError(parsedId.error),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .eq("id", parsedId.data)
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  return {
    success: true,
    data: data as Service,
  };
}

export async function createService(
  data: ServiceSchema,
): Promise<ServiceActionResponse<Service>> {
  const parsed = serviceSchema.safeParse(data);

  if (!parsed.success) {
    return {
      success: false,
      error: getValidationError(parsed.error),
    };
  }

  const supabase = await createClient();
  const payload = {
    ...parsed.data,
    description: parsed.data.description || null,
  };

  const { data: createdService, error } = await supabase
    .from("services")
    .insert(payload)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidateServicePaths();

  return {
    success: true,
    data: createdService as Service,
  };
}

export async function updateService(
  id: string,
  data: Partial<ServiceSchema>,
): Promise<ServiceActionResponse<Service>> {
  const parsedId = serviceIdSchema.safeParse(id);

  if (!parsedId.success) {
    return {
      success: false,
      error: getValidationError(parsedId.error),
    };
  }

  const parsedData = serviceUpdateSchema.safeParse(data);

  if (!parsedData.success) {
    return {
      success: false,
      error: getValidationError(parsedData.error),
    };
  }

  const supabase = await createClient();
  const payload = {
    ...parsedData.data,
    ...(parsedData.data.description !== undefined
      ? { description: parsedData.data.description || null }
      : {}),
  };

  const { data: updatedService, error } = await supabase
    .from("services")
    .update(payload)
    .eq("id", parsedId.data)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidateServicePaths();

  return {
    success: true,
    data: updatedService as Service,
  };
}

export async function toggleServiceStatus(
  id: string,
): Promise<ServiceActionResponse<Service>> {
  const parsedId = serviceIdSchema.safeParse(id);

  if (!parsedId.success) {
    return {
      success: false,
      error: getValidationError(parsedId.error),
    };
  }

  const currentService = await getService(parsedId.data);

  if (!currentService.success) {
    return currentService;
  }

  const supabase = await createClient();
  const { data: updatedService, error } = await supabase
    .from("services")
    .update({
      is_active: !currentService.data.is_active,
    })
    .eq("id", parsedId.data)
    .select()
    .single();

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidateServicePaths();

  return {
    success: true,
    data: updatedService as Service,
  };
}

export async function deleteService(
  id: string,
): Promise<ServiceActionResponse<{ id: string }>> {
  const parsedId = serviceIdSchema.safeParse(id);

  if (!parsedId.success) {
    return {
      success: false,
      error: getValidationError(parsedId.error),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  revalidateServicePaths();

  return {
    success: true,
    data: { id: parsedId.data },
  };
}
