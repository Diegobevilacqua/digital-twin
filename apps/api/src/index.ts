// Implements the endpoint contract in docs/architecture.md.

export default {
  fetch(request) {
    const { pathname } = new URL(request.url);

    switch (pathname) {
      case "/api/health":
        return request.method === "GET" ? health() : methodNotAllowed("GET");
      case "/api/chat":
        return request.method === "POST" ? chat() : methodNotAllowed("POST");
      default:
        return errorResponse(404, "not_found", "No endpoint exists at this path.");
    }
  },
} satisfies ExportedHandler<Env>;

function health(): Response {
  return Response.json({ status: "ok", service: "digital-twin-api" });
}

// Takes no request on purpose: until the chat exists, visitors' messages must
// not be read, logged or stored.
function chat(): Response {
  return errorResponse(
    501,
    "not_implemented",
    "Chat functionality has not been implemented yet.",
  );
}

function methodNotAllowed(allowedMethod: string): Response {
  return errorResponse(
    405,
    "method_not_allowed",
    "This endpoint does not support that method.",
    { Allow: allowedMethod },
  );
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  headers: Record<string, string> = {},
): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}
