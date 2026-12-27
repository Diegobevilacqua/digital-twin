// Implements the endpoint contract in docs/architecture.md.
import { chat } from "./chat";
import { errorResponse } from "./responses";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    switch (pathname) {
      case "/api/health":
        return request.method === "GET" ? health() : methodNotAllowed("GET");
      case "/api/chat":
        return request.method === "POST" ? chat(request, env) : methodNotAllowed("POST");
      default:
        return errorResponse(404, "not_found", "No endpoint exists at this path.");
    }
  },
} satisfies ExportedHandler<Env>;

function health(): Response {
  return Response.json({ status: "ok", service: "digital-twin-api" });
}

function methodNotAllowed(allowedMethod: string): Response {
  return errorResponse(
    405,
    "method_not_allowed",
    "This endpoint does not support that method.",
    { Allow: allowedMethod },
  );
}
