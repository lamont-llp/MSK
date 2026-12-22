import { useEffect, useState, type FormEvent } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { storeProducts } from "../data/products";
import { useCart } from "../cart/useCart";

interface CheckoutResponse {
  action: string;
  fields: Record<string, string>;
}

function isCheckoutResponse(value: unknown): value is CheckoutResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  if (typeof response.action !== "string" || !response.fields) return false;
  if (typeof response.fields !== "object") return false;
  return Object.values(response.fields).every(
    (field) => typeof field === "string",
  );
}

const CartCheckout = () => {
  const {
    items,
    totalZar,
    isCartOpen,
    setCartOpen,
    setQuantity,
  } = useCart();
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");

  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    const paymentStatus = currentUrl.searchParams.get("payment");
    if (paymentStatus === "returned") {
      setPaymentNotice(
        "You returned from PayFast. Payment must be verified before an order is fulfilled.",
      );
    } else if (paymentStatus === "cancelled") {
      setPaymentNotice("Checkout was cancelled. Your cart is still available.");
    }

    if (paymentStatus) {
      currentUrl.searchParams.delete("payment");
      window.history.replaceState({}, "", currentUrl);
    }
  }, []);

  const handleCheckout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerName,
          buyerEmail,
          items,
        }),
      });

      let responseBody: unknown;
      try {
        responseBody = await response.json();
      } catch {
        throw new Error("Checkout service returned an invalid response.");
      }
      if (!response.ok) {
        const message =
          responseBody &&
          typeof responseBody === "object" &&
          "error" in responseBody &&
          typeof responseBody.error === "string"
            ? responseBody.error
            : "Unable to start checkout. Please try again.";
        throw new Error(message);
      }

      if (!isCheckoutResponse(responseBody)) {
        throw new Error("PayFast returned an invalid checkout response.");
      }

      const paymentForm = document.createElement("form");
      paymentForm.method = "post";
      paymentForm.action = responseBody.action;
      paymentForm.style.display = "none";

      Object.entries(responseBody.fields).forEach(([name, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        paymentForm.appendChild(input);
      });

      document.body.appendChild(paymentForm);
      paymentForm.submit();
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Unable to start checkout. Please try again.",
      );
      setIsSubmitting(false);
    }
  };

  const dismissPaymentNotice = () => setPaymentNotice("");

  return (
    <>
      {paymentNotice && (
        <div
          className="fixed bottom-4 right-4 z-[60] flex max-w-lg items-start gap-4 rounded-xl bg-black px-5 py-4 text-white shadow-2xl"
          role="status"
        >
          <p>{paymentNotice}</p>
          <button
            type="button"
            onClick={dismissPaymentNotice}
            className="shrink-0"
            aria-label="Dismiss payment message"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {isCartOpen && (
        <div
          className="fixed inset-0 z-[70] flex justify-end bg-black/60"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCartOpen(false);
          }}
        >
          <section
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white p-6 shadow-2xl sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
          >
            <div className="mb-6 flex items-center justify-between border-b pb-5">
              <div>
                <h2 id="cart-title" className="text-2xl font-black">
                  Your Cart
                </h2>
                <p className="text-sm text-gray-500">
                  {items.length} {items.length === 1 ? "product" : "products"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-full p-2 hover:bg-gray-100"
                aria-label="Close cart"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <ShoppingBag className="mb-4 h-12 w-12 text-gray-400" />
                <p className="text-lg font-bold">Your cart is empty</p>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="mt-4 rounded-lg bg-black px-5 py-3 font-bold text-white"
                >
                  Continue shopping
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-5">
                  {items.map((item) => {
                    const product = storeProducts.find(
                      ({ id }) => id === item.productId,
                    );
                    if (!product) return null;

                    return (
                      <article
                        key={product.id}
                        className="flex items-start justify-between gap-4 border-b pb-5"
                      >
                        <div className="min-w-0">
                          <h3 className="font-bold">{product.name}</h3>
                          <p className="mt-1 text-gray-600">
                            R{product.priceZar.toFixed(2)}
                          </p>
                          <div className="mt-3 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setQuantity(product.id, item.quantity - 1)
                              }
                              className="rounded border p-1"
                              aria-label={`Decrease ${product.name} quantity`}
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span aria-label="Quantity">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setQuantity(product.id, item.quantity + 1)
                              }
                              className="rounded border p-1 disabled:opacity-40"
                              aria-label={`Increase ${product.name} quantity`}
                              disabled={item.quantity >= 10}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuantity(product.id, 0)}
                              className="ml-2 text-sm text-gray-500 hover:text-black"
                              aria-label={`Remove ${product.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <p className="shrink-0 font-bold">
                          R{(product.priceZar * item.quantity).toFixed(2)}
                        </p>
                      </article>
                    );
                  })}
                </div>

                <form onSubmit={handleCheckout} className="mt-8 space-y-4">
                  <div className="flex items-center justify-between border-t pt-5 text-lg font-black">
                    <span>Subtotal</span>
                    <span>R{totalZar.toFixed(2)}</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Shipping is not included in this checkout.
                  </p>
                  <label className="block text-sm font-bold" htmlFor="buyer-name">
                    Full name
                    <input
                      id="buyer-name"
                      name="buyerName"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={100}
                      value={buyerName}
                      onChange={(event) => setBuyerName(event.target.value)}
                      className="mt-1 w-full rounded-lg border px-3 py-3 font-normal"
                    />
                  </label>
                  <label
                    className="block text-sm font-bold"
                    htmlFor="buyer-email"
                  >
                    Email address
                    <input
                      id="buyer-email"
                      name="buyerEmail"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={buyerEmail}
                      onChange={(event) => setBuyerEmail(event.target.value)}
                      className="mt-1 w-full rounded-lg border px-3 py-3 font-normal"
                    />
                  </label>
                  {error && (
                    <p className="text-sm font-medium text-red-700" role="alert">
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-xl bg-black px-5 py-4 font-bold text-white transition-colors hover:bg-gray-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    {isSubmitting ? "Connecting to PayFast…" : "Pay with PayFast"}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
};

export default CartCheckout;
