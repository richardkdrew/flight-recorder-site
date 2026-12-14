// The model provider, wired into the core as Flight Recorder's CLI wires it (its apps/cli/src/model.ts): the Anthropic
// SDK's tool runner, here pointed at Cloudflare's AI Gateway, whose cache answers a repeated question for free (ADR 0006).
import Anthropic from "@anthropic-ai/sdk";
import type { ModelRunner } from "@flight/core";
import type { Config } from "./config";

/** The model every live run names, in one place. */
export const MODEL_ID = "claude-haiku-5-5";

/** Retries for failures a retry can fix, with the SDK's backoff, inside the run's timeout. */
const RETRIES = 2;

/** How long AI Gateway keeps a reply in its cache: a day, as the gateway's own setting. */
const CACHE_SECONDS = 86_400;

/** What the gateway said of the run's responses: whether the latest came from its cache. */
export interface CacheNotes {
  /** True when the latest response had `cf-aig-cache-status: HIT`. */
  readonly lastWasHit: () => boolean;
}

/** A tool runner on AI Gateway for one run, and the notes of its responses' cache status, for that run only. */
export function gatewayRunner(config: Config): { model: ModelRunner; cache: CacheNotes } {
  let lastHit = false;
  const noting = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const response = await fetch(input, init);
    lastHit = (response.headers.get("cf-aig-cache-status") ?? "").toUpperCase() === "HIT";
    return response;
  };
  // Every option the SDK would otherwise read from the environment is given here.
  const client = new Anthropic({
    apiKey: config.anthropicApiKey,
    baseURL: config.gatewayUrl,
    fetch: noting,
    maxRetries: RETRIES,
    logLevel: "warn",
    defaultHeaders: {
      // The key goes as Anthropic's own x-api-key header, which AI Gateway passes on. This SDK would otherwise send it
      // as an Authorization bearer token; these headers are merged after its own, and null removes that one.
      "x-api-key": config.anthropicApiKey,
      Authorization: null,
      "cf-aig-authorization": `Bearer ${config.gatewayToken}`,
      "cf-aig-cache-ttl": String(CACHE_SECONDS),
    },
  });
  const model: ModelRunner = (request, signal) =>
    client.beta.messages.toolRunner(
      {
        ...request,
        messages: [...request.messages],
        tools: [...request.tools],
        // The full history goes with every call, so the provider keeps no conversation between calls.
        thread: false,
      },
      { signal },
    );
  return { model, cache: { lastWasHit: () => lastHit } };
}
