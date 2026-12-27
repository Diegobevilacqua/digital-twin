import { askModel, type ChatMessage } from "./ai";
import {
  MAX_BODY_BYTES,
  MAX_HISTORY_MESSAGE_LENGTH,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_LENGTH,
} from "./config";
import { buildSystemPrompt } from "./prompt";
import { errorResponse } from "./responses";

/** Handles POST /api/chat. Visitors' messages are never logged or stored. */
export async function chat(request: Request, env: Env): Promise<Response> {
  // Browsers don't let other websites send JSON here without permission, which
  // this API never gives. That keeps them from using up the free quota.
  const contentType = request.headers.get("Content-Type") ?? "";
  if (contentType.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return errorResponse(415, "unsupported_media_type", "The request must be JSON.");
  }

  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY_BYTES) {
    return errorResponse(413, "request_too_large", "The conversation is too long.");
  }

  const conversation = parseConversation(new TextDecoder().decode(body));
  if (conversation instanceof Response) {
    return conversation;
  }

  // Visitors have no accounts, so the address is the only way to tell them apart.
  // People on the same network share it, which is why the limit isn't stricter.
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await env.CHAT_RATE_LIMITER.limit({ key: visitor });
  if (!success) {
    return errorResponse(
      429,
      "rate_limited",
      "You’ve sent several questions in a short time. Please wait a minute and try again.",
      { "Retry-After": "60" },
    );
  }

  const result = await askModel(env.AI, buildSystemPrompt(new Date()), conversation);
  switch (result.kind) {
    case "answer":
      return Response.json({ answer: result.answer });
    case "daily-limit":
      return errorResponse(
        429,
        "rate_limited",
        "The chat has reached its free limit for today. It resets every day at 00:00 UTC, so please come back after that.",
      );
    case "busy":
      return errorResponse(
        429,
        "rate_limited",
        "The chat is busy right now. Please try again in a minute.",
      );
    case "unavailable":
      return errorResponse(
        503,
        "chat_unavailable",
        "The chat isn't available right now. Please try again later.",
      );
  }
}

/** Returns the messages for the model, or the error response if the request isn't valid. */
function parseConversation(json: string): ChatMessage[] | Response {
  let body: unknown;
  try {
    body = JSON.parse(json);
  } catch {
    return invalidRequest("The request isn't valid JSON.");
  }

  if (!isObject(body) || typeof body["message"] !== "string") {
    return invalidRequest('"message" must be text.');
  }
  const message = body["message"].trim();
  if (message === "") {
    return errorResponse(400, "empty_message", "Please write a question first.");
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return errorResponse(
      400,
      "message_too_long",
      `Please keep your question under ${MAX_MESSAGE_LENGTH} characters.`,
    );
  }

  const history = body["history"] ?? [];
  if (!Array.isArray(history) || !history.every(isChatMessage)) {
    return invalidRequest(
      '"history" must be a list of messages with the role "user" or "assistant" and text content.',
    );
  }

  return [
    // Copies only the two known fields, so nothing else reaches the model.
    ...history.slice(-MAX_HISTORY_MESSAGES).map(({ role, content }) => ({
      role,
      content: content.slice(0, MAX_HISTORY_MESSAGE_LENGTH),
    })),
    { role: "user", content: message },
  ];
}

function invalidRequest(message: string): Response {
  return errorResponse(400, "invalid_request", message);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChatMessage(value: unknown): value is ChatMessage {
  return (
    isObject(value) &&
    (value["role"] === "user" || value["role"] === "assistant") &&
    typeof value["content"] === "string" &&
    value["content"].trim() !== ""
  );
}
