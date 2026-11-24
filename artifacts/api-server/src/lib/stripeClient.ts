import Stripe from "stripe";
import { StripeSync } from "stripe-replit-sync";

type ConnectorResponse = {
  items?: Array<{
    settings?: {
      secret_key?: unknown;
      webhook_secret?: unknown;
    };
  }>;
};

async function getStripeCredentials(): Promise<{ secretKey: string; webhookSecret?: string }> {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? `repl ${process.env.REPL_IDENTITY}`
    : process.env.WEB_REPL_RENEWAL
      ? `depl ${process.env.WEB_REPL_RENEWAL}`
      : null;

  if (!hostname || !xReplitToken) {
    throw new Error("Stripe connection is unavailable in this runtime.");
  }

  const response = await fetch(
    `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=stripe`,
    {
      headers: { Accept: "application/json", X_REPLIT_TOKEN: xReplitToken },
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) {
    throw new Error(`Could not retrieve the connected Stripe account (${response.status}).`);
  }

  const data = (await response.json()) as ConnectorResponse;
  const settings = data.items?.[0]?.settings;
  if (typeof settings?.secret_key !== "string" || !settings.secret_key) {
    throw new Error("The connected Stripe account does not provide a secret key.");
  }

  return {
    secretKey: settings.secret_key,
    webhookSecret: typeof settings.webhook_secret === "string" ? settings.webhook_secret : undefined,
  };
}

export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = await getStripeCredentials();
  return new Stripe(secretKey);
}

export async function getStripeSync(): Promise<StripeSync> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required for Stripe event synchronization.");

  const { secretKey, webhookSecret } = await getStripeCredentials();
  return new StripeSync({
    poolConfig: { connectionString: databaseUrl },
    stripeSecretKey: secretKey,
    stripeWebhookSecret: webhookSecret ?? "",
  });
}
