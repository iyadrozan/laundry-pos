export type OrderStatus =
  | "pending"
  | "processing"
  | "ready"
  | "picked_up"
  | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded";
export type PaymentMethod = "cash" | "transfer" | "midtrans";
export type OrderType = "walk_in" | "online";

export interface Service {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_per_kg: number;
  estimated_hours: number;
  icon: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  total_orders: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  created_by: string | null;
  order_type: OrderType;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  subtotal: number;
  discount: number;
  total: number;
  notes: string | null;
  estimated_done_at: string | null;
  completed_at: string | null;
  picked_up_at: string | null;
  created_at: string;
  updated_at: string;
  // Relations
  customer?: Customer;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  service_id: string;
  service_name: string;
  quantity: number;
  price_per_unit: number;
  subtotal: number;
  notes: string | null;
  created_at: string;
  // Relations
  service?: Service;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: string;
  midtrans_transaction_id: string | null;
  midtrans_snap_token: string | null;
  status: "pending" | "success" | "failed" | "expired";
  paid_at: string | null;
  raw_response: Record<string, unknown> | null;
  created_at: string;
}

// Cart types untuk POS
export interface CartItem {
  service: Service;
  quantity: number;
  subtotal: number;
  notes?: string;
}

export interface CartState {
  items: CartItem[];
  customer: Customer | null;
  discount: number;
  notes: string;
  addItem: (service: Service, quantity: number, notes?: string) => void;
  updateItemQuantity: (serviceId: string, quantity: number) => void;
  removeItem: (serviceId: string) => void;
  setCustomer: (customer: Customer | null) => void;
  setDiscount: (amount: number) => void;
  setNotes: (notes: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getTotal: () => number;
}
