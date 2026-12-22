import { useMemo, useState, type ReactNode } from "react";
import { storeProducts } from "../data/products";
import { CartContext, type CartItem } from "./CartContext";

interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);

  const value = useMemo(() => {
    const itemCount = items.reduce((total, item) => total + item.quantity, 0);
    const totalZar = items.reduce((total, item) => {
      const product = storeProducts.find(({ id }) => id === item.productId);
      return total + (product?.priceZar ?? 0) * item.quantity;
    }, 0);

    return {
      items,
      itemCount,
      totalZar,
      isCartOpen,
      setCartOpen,
      addItem(productId: number) {
        setItems((currentItems) => {
          const currentItem = currentItems.find(
            (item) => item.productId === productId,
          );
          if (currentItem) {
            if (currentItem.quantity >= 10) return currentItems;
            return currentItems.map((item) =>
              item.productId === productId
                ? { ...item, quantity: item.quantity + 1 }
                : item,
            );
          }

          return [...currentItems, { productId, quantity: 1 }];
        });
      },
      setQuantity(productId: number, quantity: number) {
        setItems((currentItems) =>
          quantity <= 0
            ? currentItems.filter((item) => item.productId !== productId)
            : currentItems.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: Math.min(quantity, 10) }
                  : item,
              ),
        );
      },
      clearCart() {
        setItems([]);
      },
    };
  }, [items, isCartOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
