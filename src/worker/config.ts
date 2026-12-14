// The Worker's configuration, read once per request into one typed object (TYPESCRIPT.md section 5): the five secrets
// the owner sets, and where Turnstile's siteverify is. With any secret missing, live questions are off (not_configured):
// so `make dev`, CI and the smoke check run with no key anywhere, and nothing local can reach the model.
import * as z from "zod";
import type { EventLog } from "./event-log";

/** Turnstile's siteverify, unless TURNSTILE_VERIFY_URL names another (the acceptance tests' fake). */
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const Secret = z.string().trim().min(1);

const Secrets = z.object({
  ANTHROPIC_API_KEY: Secret,
  AI_GATEWAY_URL: z.url({ protocol: /^https?$/ }),
  AI_GATEWAY_TOKEN: Secret,
  TURNSTILE_SECRET_KEY: Secret,
  TURNSTILE_SITE_KEY: Secret,
  TURNSTILE_VERIFY_URL: z.url({ protocol: /^https?$/ }).optional(),
});

export interface Config {
  readonly anthropicApiKey: string;
  /** `https://gateway.ai.cloudflare.com/v1/<account id>/flight-recorder-site/anthropic`, with no trailing slash. */
  readonly gatewayUrl: string;
  readonly gatewayToken: string;
  readonly turnstileSecretKey: string;
  readonly turnstileSiteKey: string;
  readonly turnstileVerifyUrl: string;
}

/** The secrets, or null when any is missing or empty, which turns live questions off. */
export function readConfig(env: unknown): Config | null {
  const parsed = Secrets.safeParse(env);
  if (!parsed.success) return null;
  const secrets = parsed.data;
  return {
    anthropicApiKey: secrets.ANTHROPIC_API_KEY,
    gatewayUrl: secrets.AI_GATEWAY_URL.replace(/\/+$/, ""),
    gatewayToken: secrets.AI_GATEWAY_TOKEN,
    turnstileSecretKey: secrets.TURNSTILE_SECRET_KEY,
    turnstileSiteKey: secrets.TURNSTILE_SITE_KEY,
    turnstileVerifyUrl: secrets.TURNSTILE_VERIFY_URL ?? TURNSTILE_VERIFY_URL,
  };
}

/** The Worker's bindings, with the events' namespace typed by its class: `wrangler types` reads the class from the
 * built bundle, which does not exist when the types are generated, so it types the namespace without one. */
export interface Bindings {
  readonly ledger: D1Database;
  readonly events: DurableObjectNamespace<EventLog>;
}

/**
 * Narrows the EVENTS binding to the namespace of EventLog: wrangler.json binds EVENTS to that class and no other, and
 * this is the one place that names it. False only if the binding is not a Durable Object namespace at all.
 */
function isEventLogNamespace(namespace: DurableObjectNamespace): namespace is DurableObjectNamespace<EventLog> {
  return typeof namespace.getByName === "function";
}

export function bindings(env: Env): Bindings {
  const events = env.EVENTS;
  if (!isEventLogNamespace(events)) throw new Error("the EVENTS binding is not a Durable Object namespace");
  return { ledger: env.LEDGER, events };
}
