import { z } from "zod";

const emojiRegex = /^\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*$/u;

export const serviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama layanan minimal 2 karakter"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug wajib diisi")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug hanya boleh lowercase, angka, dan dash",
    ),
  description: z.string().trim().optional(),
  price_per_kg: z
    .number({
      error: "Harga per kg wajib berupa angka",
    })
    .min(1000, "Harga per kg minimal 1000"),
  estimated_hours: z
    .number({
      error: "Estimasi jam wajib berupa angka",
    })
    .min(1, "Estimasi jam minimal 1"),
  icon: z
    .string()
    .trim()
    .min(1, "Icon wajib diisi")
    .regex(emojiRegex, "Icon harus berupa emoji"),
  is_active: z.boolean().default(true),
});

export type ServiceSchema = z.infer<typeof serviceSchema>;
