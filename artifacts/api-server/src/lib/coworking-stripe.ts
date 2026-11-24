import type Stripe from "stripe";
import { getUncachableStripeClient } from "./stripeClient";

export async function createDailyDeskPrice(
  amountCents: number,
  existingProductId: string | null,
): Promise<{ productId: string; priceId: string }> {
  const stripe = await getUncachableStripeClient();
  let productId = existingProductId;

  if (productId) {
    const currentProduct = await stripe.products.retrieve(productId);
    if (currentProduct.deleted) productId = null;
  }
  if (!productId) {
    const product = await stripe.products.create({
      name: "Știrbei Center — shared office",
      description: "Daily desk reservation in the Știrbei Center co-working space.",
      metadata: { product_type: "coworking_daily_desk" },
    });
    productId = product.id;
  }

  const price = await stripe.prices.create({
    product: productId,
    unit_amount: amountCents,
    currency: "ron",
    metadata: { product_type: "coworking_daily_desk" },
  });
  return { productId, priceId: price.id };
}

export async function createDailyDeskCheckout(input: {
  priceId: string;
  amountCents: number;
  quantity: number;
  customerEmail: string;
  reservationId: string;
  bookingDate: string;
  deskIds: number[];
  origin: string;
  expiresAt: Date;
}): Promise<Stripe.Checkout.Session> {
  const stripe = await getUncachableStripeClient();
  return stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: input.priceId, quantity: input.quantity }],
    customer_email: input.customerEmail,
    client_reference_id: input.reservationId,
    success_url: `${input.origin}/coworking?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}/coworking?checkout=cancel`,
    expires_at: Math.floor(input.expiresAt.getTime() / 1000),
    metadata: {
      reservationId: input.reservationId,
      bookingDate: input.bookingDate,
      deskIds: input.deskIds.join(","),
      amountCents: String(input.amountCents),
    },
  });
}

export async function retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  const stripe = await getUncachableStripeClient();
  return stripe.checkout.sessions.retrieve(sessionId);
}
