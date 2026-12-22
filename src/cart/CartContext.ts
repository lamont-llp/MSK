import { createContext } from "react";

export interface CartItem {
  productId: number;
  quantity: number;
}

export interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  totalZar: number;
  isCartOpen: boolean;
  setCartOpen: (isOpen: boolean) => void;
  addItem: (productId: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
}

export const CartContext = createContext<CartContextValue | undefined>(
  undefined,
);
