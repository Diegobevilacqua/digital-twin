import { MAX_OUTPUT_TOKENS, MODEL_ID, MODEL_TIMEOUT_MS, TEMPERATURE } from "./config";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type ModelResult =
  | { kind: "answer"; answer: string }
  | { kind: "daily-limit" }
  | { kind: "busy" }
  | { kind: "unavailable" };

/**
 * Asks the model for an answer. It doesn't retry or try another model.
 *
 * Don't add the "gateway" option: AI Gateway can store messages and charge
 * prepaid credits. See "Rules for calling the model" in docs/architecture.md.
 */
export async function askModel(
  ai: Ai,
  systemPrompt: string,
  messages: readonly ChatMessage[],
): Promise<ModelResult> {
  try {
    const output = await ai.run(
      MODEL_ID,
      {
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        temperature: TEMPERATURE,
        // On by default. Reasoning would use up the tokens meant for the answer.
        chat_template_kwargs: { enable_thinking: false },
      },
      { signal: AbortSignal.timeout(MODEL_TIMEOUT_MS) },
    );

    const choice = output.choices[0];
    const answer = choice?.message.content?.trim();
    if (!answer) {
      console.error("Workers AI: the response has no answer.");
      return { kind: "unavailable" };
    }
    // "length" means that the answer reached MAX_OUTPUT_TOKENS and was cut.
    return { kind: "answer", answer: choice?.finish_reason === "length" ? `${answer}…` : answer };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Workers AI errors have messages such as "3040: Capacity temporarily exceeded".
 * Only the name and the code are logged, in case the rest repeats a visitor's
 * message. The codes: https://developers.cloudflare.com/workers-ai/platform/errors/
 */
function failure(error: unknown): ModelResult {
  const { name, message } = error instanceof Error ? error : { name: "Unknown error", message: "" };
  const code = /^(?:\w+: )?(\d{3,5}):/.exec(message)?.[1];
  console.error(`Workers AI: request failed (${name}, code ${code ?? "none"}).`);

  if (code === "3036" || message.includes("daily free allocation")) {
    return { kind: "daily-limit" };
  }
  return { kind: code === "3040" || code === "429" ? "busy" : "unavailable" };
}
