import { createHash, randomBytes } from "node:crypto";
import { storeProducts } from "../src/data/products.ts";

interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  setHeader(name: string, value: string): void;
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

interface CheckoutItem {
  productId: number;
  quantity: number;
}

interface CheckoutBody {
  buyerName: string;
  buyerEmail: string;
  items: CheckoutItem[];
}

const productsById = new Map(storeProducts.map((product) => [product.id, product]));
const environment = (
  globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  }
).process?.env ?? {};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCheckoutBody(value: unknown): CheckoutBody | null {
  let body = value;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return null;
    }
  }
  if (!isRecord(body)) return null;

  const buyerName =
    typeof body.buyerName === "string" ? body.buyerName.trim() : "";
  const buyerEmail =
    typeof body.buyerEmail === "string" ? body.buyerEmail.trim() : "";
  if (
    buyerName.length < 2 ||
    buyerName.length > 100 ||
    buyerEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)
  ) {
    return null;
  }

  if (!Array.isArray(body.items) || body.items.length === 0) return null;
  if (body.items.length > storeProducts.length) return null;

  const seenProductIds = new Set<number>();
  const items: CheckoutItem[] = [];
  for (const candidate of body.items) {
    if (!isRecord(candidate)) return null;
    const { productId, quantity } = candidate;
    if (
      typeof productId !== "number" ||
      !Number.isInteger(productId) ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10 ||
      !productsById.has(productId) ||
      seenProductIds.has(productId)
    ) {
      return null;
    }
    seenProductIds.add(productId);
    items.push({ productId, quantity });
  }

  return { buyerName, buyerEmail, items };
}

function formEncode(value: string): string {
  return encodeURIComponent(value)
    .replace(/[!'()*~]/g, (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    )
    .replace(/%20/g, "+");
}

function createSignature(
  fields: Record<string, string>,
  passphrase: string,
): string {
  const signatureData = Object.entries(fields)
    .filter(([, value]) => value !== "")
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${key}=${formEncode(value)}`)
    .join("&");
  const data = passphrase
    ? `${signatureData}&passphrase=${formEncode(passphrase)}`
    : signatureData;

  return createHash("md5").update(data).digest("hex");
}

function getPublicSiteUrl(): URL | null {
  const configuredUrl = environment.PUBLIC_SITE_URL;
  if (!configuredUrl) return null;

  try {
    const siteUrl = new URL(configuredUrl);
    if (
      siteUrl.protocol !== "https:" ||
      siteUrl.username ||
      siteUrl.password ||
      siteUrl.search ||
      siteUrl.hash
    ) {
      return null;
    }
    return siteUrl;
  } catch {
    return null;
  }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const checkout = parseCheckoutBody(req.body);
  if (!checkout) {
    return res.status(400).json({
      error: "Enter a valid name, email address, and cart before checking out.",
    });
  }

  const merchantId = environment.PAYFAST_MERCHANT_ID;
  const merchantKey = environment.PAYFAST_MERCHANT_KEY;
  const passphrase = environment.PAYFAST_PASSPHRASE ?? "";
  const sandboxSetting = environment.PAYFAST_SANDBOX;
  const siteUrl = getPublicSiteUrl();
  if (
    !merchantId ||
    !merchantKey ||
    !siteUrl ||
    (sandboxSetting !== undefined &&
      sandboxSetting !== "true" &&
      sandboxSetting !== "false")
  ) {
    return res.status(503).json({
      error: "PayFast checkout is not configured. Please contact the store.",
    });
  }

  const totalCents = checkout.items.reduce((total, item) => {
    const product = productsById.get(item.productId);
    return total + (product ? Math.round(product.priceZar * 100) : 0) * item.quantity;
  }, 0);
  if (totalCents <= 0) {
    return res.status(400).json({ error: "Your cart total must be positive." });
  }

  const firstNameParts = checkout.buyerName.split(/\s+/);
  const fields: Record<string, string> = {
    merchant_id: merchantId,
    merchant_key: merchantKey,
    return_url: new URL("/?payment=returned", siteUrl).toString(),
    cancel_url: new URL("/?payment=cancelled", siteUrl).toString(),
    m_payment_id: `MSK-${Date.now()}-${randomBytes(4).toString("hex")}`,
    amount: (totalCents / 100).toFixed(2),
    item_name: "MSK Store Order",
    item_description: checkout.items
      .map((item) => {
        const product = productsById.get(item.productId);
        return product ? `${product.name} x ${item.quantity}` : "";
      })
      .filter(Boolean)
      .join(", ")
      .slice(0, 255),
    name_first: firstNameParts[0],
    name_last: firstNameParts.slice(1).join(" "),
    email_address: checkout.buyerEmail,
  };
  const isSandbox = sandboxSetting !== "false";

  fields.signature = createSignature(fields, passphrase);

  return res.status(200).json({
    action: isSandbox
      ? "https://sandbox.payfast.co.za/eng/process"
      : "https://www.payfast.co.za/eng/process",
    fields,
  });
}
