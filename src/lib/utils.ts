import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format angka ke Rupiah
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format tanggal ke Indonesia
export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

// Format datetime ke Indonesia
export function formatDateTime(date: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

// Generate compact order number that stays within the DB varchar(20) limit.
export function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LD${timestamp}${random}`;
}

// Format nomor HP Indonesia
export function formatPhone(phone: string): string {
  // Remove non-digits
  const cleaned = phone.replace(/\D/g, "");
  // Format: 0812-3456-7890
  if (cleaned.length >= 10) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
  }
  return phone;
}

// Hitung estimasi selesai
export function calculateEstimatedDone(hours: number): Date {
  const now = new Date();
  now.setHours(now.getHours() + hours);
  return now;
}

// Status badge color
export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    processing: "bg-blue-100 text-blue-800",
    ready: "bg-green-100 text-green-800",
    picked_up: "bg-gray-100 text-gray-800",
    cancelled: "bg-red-100 text-red-800",
    unpaid: "bg-orange-100 text-orange-800",
    paid: "bg-emerald-100 text-emerald-800",
    refunded: "bg-purple-100 text-purple-800",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
}

// Status label Indonesia
export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "Menunggu",
    processing: "Diproses",
    ready: "Selesai",
    picked_up: "Diambil",
    cancelled: "Dibatalkan",
    unpaid: "Belum Bayar",
    paid: "Lunas",
    refunded: "Refund",
  };
  return labels[status] || status;
}
