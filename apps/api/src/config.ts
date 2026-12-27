/** A model that runs on Cloudflare. Models from other companies don't start with "@cf/". */
type CloudflareModelId = Extract<keyof AiModels, `@cf/${string}`>;

/**
 * The only language model this project may use.
 *
 * Any other kind of model fails the type check, and with it the build. Keep
 * this a constant in the source: a Wrangler variable could be changed in the
 * Cloudflare dashboard without that check.
 *
 * What keeps the chat free is the account's Workers Free plan. See "Rules for
 * calling the model" in docs/architecture.md before changing the model.
 */
export const MODEL_ID = "@cf/google/gemma-4-26b-a4b-it" satisfies CloudflareModelId;

/** The longest answer the model may write, in tokens. */
export const MAX_OUTPUT_TOKENS = 600;

/** Low, so that answers stay close to the knowledge base. */
export const TEMPERATURE = 0.2;

/** How long to wait for the model. The page waits a little longer than this. */
export const MODEL_TIMEOUT_MS = 45_000;

/** Also set in apps/web/src/api/chat.ts, which limits the text box. */
export const MAX_MESSAGE_LENGTH = 1_000;

/** Older messages are dropped before calling the model. */
export const MAX_HISTORY_MESSAGES = 8;

/** Longer history messages are cut. An answer of 600 tokens is well below this. */
export const MAX_HISTORY_MESSAGE_LENGTH = 4_000;

export const MAX_BODY_BYTES = 64 * 1024;
