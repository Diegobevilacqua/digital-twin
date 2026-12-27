/** An OpenRouter model ID that is free to call. Paid IDs don't end in ":free". */
type FreeModelId = `${string}/${string}:free`;

/**
 * The only language model this project may use. No code calls it yet.
 *
 * An ID that doesn't end in ":free" fails the type check, and with it the
 * build. Keep this a constant in the source: a Wrangler variable could be
 * changed in the Cloudflare dashboard or in .dev.vars without that check.
 *
 * The other rules that keep the chat free are in docs/architecture.md.
 */
export const MODEL_ID: FreeModelId = "google/gemma-4-31b-it:free";
