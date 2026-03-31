import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { CartItem, CartState, Customer, Service } from "@/types";

function calculateItemSubtotal(service: Service, quantity: number) {
  return service.price_per_kg * quantity;
}

function createCartItem(
  service: Service,
  quantity: number,
  notes = "",
): CartItem {
  return {
    service,
    quantity,
    notes,
    subtotal: calculateItemSubtotal(service, quantity),
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      customer: null,
      discount: 0,
      notes: "",

      addItem: (service: Service, quantity: number, notes = "") => {
        if (quantity <= 0) {
          return;
        }

        set((state) => {
          const existingItem = state.items.find(
            (item) => item.service.id === service.id,
          );

          if (!existingItem) {
            return {
              items: [...state.items, createCartItem(service, quantity, notes)],
            };
          }

          return {
            items: state.items.map((item) =>
              item.service.id === service.id
                ? {
                    ...item,
                    quantity: item.quantity + quantity,
                    notes: notes || item.notes,
                    subtotal: calculateItemSubtotal(
                      item.service,
                      item.quantity + quantity,
                    ),
                  }
                : item,
            ),
          };
        });
      },

      updateItemQuantity: (serviceId: string, quantity: number) => {
        if (quantity <= 0) {
          set((state) => ({
            items: state.items.filter((item) => item.service.id !== serviceId),
          }));
          return;
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.service.id === serviceId
              ? {
                  ...item,
                  quantity,
                  subtotal: calculateItemSubtotal(item.service, quantity),
                }
              : item,
          ),
        }));
      },

      removeItem: (serviceId: string) => {
        set((state) => ({
          items: state.items.filter((item) => item.service.id !== serviceId),
        }));
      },

      setCustomer: (customer: Customer | null) => {
        set({ customer });
      },

      setDiscount: (amount: number) => {
        set({ discount: Math.max(0, amount) });
      },

      setNotes: (notes: string) => {
        set({ notes });
      },

      clearCart: () => {
        set({
          items: [],
          customer: null,
          discount: 0,
          notes: "",
        });
      },

      getSubtotal: () => {
        return get().items.reduce((total, item) => total + item.subtotal, 0);
      },

      getTotal: () => {
        const { discount, getSubtotal } = get();
        return Math.max(0, getSubtotal() - discount);
      },
    }),
    {
      name: "laundry-pos-cart",
      partialize: (state) => ({
        items: state.items,
        customer: state.customer,
        discount: state.discount,
        notes: state.notes,
      }),
    },
  ),
);
