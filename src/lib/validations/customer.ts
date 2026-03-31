import { z } from "zod";

const normalizedPhoneRegex = /^08[1-9][0-9]{7,10}$/;

export function normalizeIndonesianPhoneNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.startsWith("62")) {
    return `0${digits.slice(2)}`;
  }

  if (digits.startsWith("8")) {
    return `0${digits}`;
  }

  return digits;
}

const phoneSchema = z
  .string()
  .trim()
  .transform(normalizeIndonesianPhoneNumber)
  .refine(
    (phone) => normalizedPhoneRegex.test(phone),
    "Format nomor HP tidak valid (contoh: 081234567890)",
  );

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(100, "Nama maksimal 100 karakter"),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .optional()
    .or(z.literal("")),
  address: z
    .string()
    .trim()
    .max(500, "Alamat maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
});

export type CustomerInput = z.infer<typeof customerSchema>;

export const updateCustomerSchema = customerSchema.partial();
