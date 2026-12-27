// Client for POST /api/chat. The contract is in docs/architecture.md.

/** Longer than the Worker waits for the model, so that its error arrives first. */
const TIMEOUT_MS = 55_000;

/** These two match the limits in apps/api/src/config.ts. */
export const MAX_MESSAGE_LENGTH = 1_000;
const MAX_HISTORY_MESSAGES = 8;

const GENERAL_ERROR =
  "The chat service is unavailable or sent an unexpected reply. Please try again later.";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type ChatOutcome =
  | { kind: "answer"; answer: string }
  | { kind: "error"; message: string };

/** Sends a visitor's message with the conversation so far, oldest message first. */
export async function sendChatMessage(
  message: string,
  history: readonly ChatMessage[],
): Promise<ChatOutcome> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: history.slice(-MAX_HISTORY_MESSAGES) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: unknown = await response.json();
    if (response.ok && isAnswer(body)) {
      return { kind: "answer", answer: body.answer };
    }
    if (!response.ok && isApiError(body)) {
      return { kind: "error", message: body.error.message };
    }
  } catch {
    // The API is unreachable, took too long or didn't send JSON.
  }
  return { kind: "error", message: GENERAL_ERROR };
}

function isAnswer(body: unknown): body is { answer: string } {
  return (
    typeof body === "object" &&
    body !== null &&
    "answer" in body &&
    typeof body.answer === "string"
  );
}

interface ApiError {
  error: { code: string; message: string };
}

function isApiError(body: unknown): body is ApiError {
  return (
    typeof body === "object" &&
    body !== null &&
    "error" in body &&
    typeof body.error === "object" &&
    body.error !== null &&
    "code" in body.error &&
    typeof body.error.code === "string" &&
    "message" in body.error &&
    typeof body.error.message === "string"
  );
}
