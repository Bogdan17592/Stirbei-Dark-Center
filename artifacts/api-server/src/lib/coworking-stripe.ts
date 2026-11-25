import { ReplitConnectors } from "@replit/connectors-sdk";

type StripeProduct = { id: string; deleted?: boolean };
type StripePrice = { id: string };
type StripeCheckoutSession = {
  id: string;
  url: string | null;
  status: string | null;
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
  metadata: Record<string, string> | null;
  client_reference_id: string | null;
  customer: string | { id: string } | null;
};

const connectors = new ReplitConnectors();

async function stripeRequest<T>(
  path: string,
  method: "GET" | "POST",
  values?: Record<string, string>,
): Promise<T> {
  const form = new URLSearchParams(values);
  const response = await connectors.proxy("stripe", path, {
    method,
    headers: values ? { "Content-Type": "application/x-www-form-urlencoded" } : undefined,
    body: values ? form.toString() : undefined,
  });
  const text = await response.text();
  let payload: unknown = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Stripe returned an unreadable response.");
  }
  if (!response.ok) {
    const message = (payload as { error?: { message?: unknown } }).error?.message;
    throw new Error(typeof message === "string" ? message : "Stripe rejected the request.");
  }
  return payload as T;
}

export async function createDailyDeskPrice(
  amountCents: number,
  existingProductId: string | null,
): Promise<{ productId: string; priceId: string }> {
  let productId = existingProductId;

  if (productId) {
    const currentProduct = await stripeRequest<StripeProduct>(`/v1/products/${encodeURIComponent(productId)}`, "GET");
    if (currentProduct.deleted) productId = null;
  }
  if (!productId) {
    const product = await stripeRequest<StripeProduct>("/v1/products", "POST", {
      name: "Știrbei Center — shared office",
      description: "Daily desk reservation in the Știrbei Center co-working space.",
      "metadata[product_type]": "coworking_daily_desk",
    });
    productId = product.id;
  }

  const price = await stripeRequest<StripePrice>("/v1/prices", "POST", {
    product: productId,
    unit_amount: String(amountCents),
    currency: "ron",
    "metadata[product_type]": "coworking_daily_desk",
  });
  return { productId, priceId: price.id };
}

export async function createDailyDeskCheckout(input: {
  lineItems: { priceId: string; quantity: number }[];
  amountCents: number;
  customerEmail: string;
  reservationId: string;
  bookingDates: string[];
  deskIds: number[];
  origin: string;
  expiresAt: Date;
}): Promise<StripeCheckoutSession> {
  const values: Record<string, string> = {
    mode: "payment",
    customer_email: input.customerEmail,
    client_reference_id: input.reservationId,
    success_url: `${input.origin}/coworking/checkout?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/coworking/checkout?checkout=cancel&reservation_id=${encodeURIComponent(input.reservationId)}`,
    expires_at: String(Math.floor(input.expiresAt.getTime() / 1000)),
    "metadata[reservationId]": input.reservationId,
    "metadata[bookingDate]": input.bookingDates[0],
    "metadata[bookingDates]": input.bookingDates.join(","),
    "metadata[deskIds]": input.deskIds.join(","),
    "metadata[amountCents]": String(input.amountCents),
  };
  input.lineItems.forEach((item, index) => {
    values[`line_items[${index}][price]`] = item.priceId;
    values[`line_items[${index}][quantity]`] = String(item.quantity);
  });
  return stripeRequest<StripeCheckoutSession>("/v1/checkout/sessions", "POST", values);
}

export async function retrieveCheckoutSession(sessionId: string): Promise<StripeCheckoutSession> {
  return stripeRequest<StripeCheckoutSession>(
    `/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
    "GET",
  );
}

export async function expireDailyDeskCheckout(sessionId: string): Promise<StripeCheckoutSession> {
  return stripeRequest<StripeCheckoutSession>(
    `/v1/checkout/sessions/${encodeURIComponent(sessionId)}/expire`,
    "POST",
  );
}
