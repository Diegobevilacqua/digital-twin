# Architecture

This repository contains a web page, an API and a knowledge base. Together they let visitors chat with an AI representation of a professional profile. One Cloudflare Worker serves all of it at <https://digital-twin.diegofbevilacqua1998.workers.dev>.

## Components

| Component | Location | What it is |
| --- | --- | --- |
| Web app | `apps/web` | A React page with the photo, name and chat. The Worker serves the built files. |
| API | `apps/api` | A Cloudflare Worker with the two endpoints described below. It calls the language model and returns its answer. |
| Knowledge base | `knowledge` | Markdown files about the owner's profile, experience, skills, education and projects, bundled into the Worker. |
| Language model | Outside the repository | `@cf/google/gemma-4-26b-a4b-it` on Cloudflare Workers AI. The ID is set in `apps/api/src/config.ts`. |

### Where the page gets its content

- **Profile text:** Everything the page says about the person comes from `apps/web/src/content/profile.ts`. That includes the page title and description, which `apps/web/vite.config.ts` writes into `index.html` at build time because link previews don't run JavaScript.
- **Photo and CV:** These are optional files in `apps/web/src/assets`. Vite looks for them at build time, so the page never points to a file that doesn't exist.
- **Chat status:** `chatStatus` in `apps/web/src/content/chat.ts` decides whether the page presents the chat as "coming soon" or "online". It's a fixed setting, not a live check of the API.

Nothing on the page comes from `knowledge/`, so both places need updating when the profile changes.

## Request flow

### In local development

1. The browser loads the page from the Vite dev server at `http://localhost:5173`.
2. Sending a message makes a `POST` request to `/api/chat` on the same origin, with the answered part of the conversation. The page keeps the conversation in memory only.
3. Vite forwards requests under `/api` to the Worker at `http://127.0.0.1:8787`.
4. The Worker checks the request (`chat.ts`) and rejects invalid ones without calling the model.
5. It builds the system prompt (`prompt.ts`) from the assistant's instructions, today's date, the knowledge files (`knowledge.ts`) and the list of documented skills, which comes from `skills.md`. The assistant speaks in the first person for Diego, but never claims to be human.
6. It sends the prompt, up to 8 earlier messages and the question to Workers AI through the `AI` binding (`ai.ts`), and waits up to 45 seconds. It doesn't retry. The Worker runs locally, but the model always runs on Cloudflare.
7. The page shows the answer or the error message. It never makes up an answer.

The Worker's address is written as `127.0.0.1` in both configurations because `localhost` can resolve to an IPv6 address on Windows, where the Worker isn't listening.

### In production

The flow is the same without the Vite proxy, because the page and the API share one address. Cloudflare first looks for a built file that matches the path, which is free and doesn't run the Worker. Everything else goes to the Worker, so an address that doesn't exist gets the JSON `404` below.

`npm run deploy` passes the built page to Wrangler with `--assets`. The folder isn't in `wrangler.jsonc`, because `npm run dev:api` would then need the page to be built first.

## Endpoint contract

Every response is JSON with `Content-Type: application/json`. Paths must match exactly, and query strings are ignored.

| Request | Status | Error code |
| --- | --- | --- |
| `GET /api/health` | `200` | None |
| `POST /api/chat` | `200` | [Several](#post-apichat) |
| Any other method on those two paths | `405` | `method_not_allowed` |
| Any other path | `404` | `not_found` |

All errors have the same shape. `code` is stable and meant for programs; `message` is meant for people.

```json
{ "error": { "code": "...", "message": "..." } }
```

### `GET /api/health`

Shows that the Worker is running. Returns `200`:

```json
{ "status": "ok", "service": "digital-twin-api" }
```

### `POST /api/chat`

The request must have `Content-Type: application/json` and at most 64 KB:

```json
{
  "message": "What experience do you have with AWS?",
  "history": [
    { "role": "user", "content": "Where do you work?" },
    { "role": "assistant", "content": "I work at Globant." }
  ]
}
```

- `message` is required and can have up to 1,000 characters.
- `history` is optional, with the oldest message first. The only roles are `user` and `assistant`; any other role makes the request invalid. The model gets the latest 8 messages, each cut at 4,000 characters.
- Any other field is ignored, so a visitor can't choose the model or change its settings.

Returns `200`:

```json
{ "answer": "..." }
```

| Status | Error code | When |
| --- | --- | --- |
| `400` | `invalid_request` | The JSON, `message` or `history` isn't valid |
| `400` | `empty_message` | The message is empty |
| `400` | `message_too_long` | The message is over 1,000 characters |
| `413` | `request_too_large` | The request is over 64 KB |
| `415` | `unsupported_media_type` | The request isn't JSON |
| `429` | `rate_limited` | The visitor sent too many questions in a minute, the free daily allocation is used up, or the model is busy. `message` says which, and only the first one has a `Retry-After` header |
| `503` | `chat_unavailable` | Workers AI failed or took too long |

`chat_unavailable` doesn't say why. The Worker logs the error's name and code, without the visitor's messages or the rest of Cloudflare's reply.

### Wrong method

Returns `405` with an `Allow` header naming the supported method: `GET` for `/api/health`, `POST` for `/api/chat`.

```json
{
  "error": {
    "code": "method_not_allowed",
    "message": "This endpoint does not support that method."
  }
}
```

### Unknown path

Returns `404`:

```json
{
  "error": {
    "code": "not_found",
    "message": "No endpoint exists at this path."
  }
}
```

### CORS

The API sends no CORS headers, and `POST /api/chat` only accepts JSON. Together, these stop other websites from using the chat from a visitor's browser. They don't stop scripts or bots. The page's own requests are same-origin: locally they go through the Vite proxy, and in production the Worker serves the page too.

## How the project rules shape the design

### The project must cost $0 to run

- Hosting and the language model are limited to the free plan of Cloudflare Workers.
- The only model is `@cf/google/gemma-4-26b-a4b-it`, and there is never a paid fallback. See [the rules for calling the model](#rules-for-calling-the-model).
- There is no database or vector database. Wrangler bundles the Markdown files in `knowledge/` into the Worker as text, and the whole knowledge base goes into every prompt. It's small enough (about 16,000 characters) that searching for the relevant parts isn't needed. In production, updating it means building and deploying the Worker again. `knowledge/projects/_template.md` is only a form for new projects and isn't bundled.

These are the free limits that matter most, taken from the official pages on 26 December 2026:

| Service | Free limit | Source |
| --- | --- | --- |
| Workers AI | 10,000 Neurons per day for the whole account, reset at 00:00 UTC | [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) |
| Workers AI text generation | 300 requests per minute | [Workers AI limits](https://developers.cloudflare.com/workers-ai/platform/limits/) |
| Cloudflare Workers | 100,000 requests per day and 10 ms of CPU time per request | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Workers static assets | Requests for static files are free and unlimited | [Static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |

### Rules for calling the model

These rules were checked against Cloudflare's documentation on 26 December 2026.

**The plan is what keeps the chat free.** On Workers Free, a question over the daily allocation [fails with an error](https://developers.cloudflare.com/workers-ai/platform/pricing/), and that is the intended behavior. On Workers Paid, the same question would be charged at $0.011 per 1,000 Neurons, on top of the plan's monthly price. The code can't tell the two plans apart, so nothing in this repository would stop those charges.

1. **Keep the account on Workers Free, without a payment method.** Never upgrade it to get past the limit. If the account is ever upgraded for another project, move this one to a separate free account first.
2. **Let the chat fail when the allocation runs out.** The API returns `429` and the page tells the visitor when the limit resets. It must never switch to another model, provider or plan.
3. **Only use models hosted by Cloudflare.** `MODEL_ID` is a constant in `apps/api/src/config.ts`, and an ID that isn't a known `@cf/` model fails the type check and the build. Some `@cf/` models [need a paid plan](https://developers.cloudflare.com/workers-ai/platform/pricing/), and the build doesn't detect those. On Workers Free they fail with code `5035`.
4. **Don't use AI Gateway.** It can charge [prepaid credits](https://developers.cloudflare.com/ai-gateway/features/unified-billing/) and store messages. In the code, this means never passing the `gateway` option to `env.AI.run()`.
5. **Keep reasoning off.** It's on by default for this model. It would use Neurons and take up the space meant for the answer.

**What a question uses:** This model costs [9,091 Neurons per million input tokens and 27,273 per million output tokens](https://developers.cloudflare.com/workers-ai/platform/pricing/). The system prompt has about 19,000 characters, roughly 4,500 tokens, so it uses about 41 Neurons each time. A typical answer adds about 7. That makes about 50 Neurons per question and 200 questions per day, before counting the conversation history. These are estimates that haven't been compared with real use. Making the knowledge base longer reduces the number of questions per day.

**Local development uses the same allocation.** Workers AI [can't run locally](https://developers.cloudflare.com/workers-ai/configuration/bindings/), so `"remote": true` in `wrangler.jsonc` sends local questions to Cloudflare. For this, `wrangler dev` opens a temporary preview session in the account. It doesn't deploy the Worker.

### What happens to visitors' messages

Messages go from the Worker to Workers AI, and both run on Cloudflare. This project doesn't store or log them. Cloudflare's [data usage policy](https://developers.cloudflare.com/workers-ai/platform/data-usage/) says:

- **Retention:** Cloudflare doesn't keep the messages or the answers after it has delivered the response.
- **Training:** It doesn't use them to train AI models.
- **What it can keep:** Operational data without the content, such as times, sizes, Neuron counts and error codes.
- **Exceptions:** It may analyze or keep content to meet legal obligations or its agreements, but not to train models or improve products. Features that store data, such as AI Gateway logs, follow their own rules. This project uses none of them.

The [model's page](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/) also lists it as having zero data retention. Google made the model, but Cloudflare runs it.

### No secrets in the browser or in Git

- The chat needs no API key. The Worker reaches the model through the `AI` binding in `wrangler.jsonc`, which contains no secret.
- For local development, Wrangler uses your Cloudflare login, which it keeps in your user profile, outside the repository. Never commit a Cloudflare API token.
- The browser only calls this project's API, never Workers AI.
- If a secret is ever needed, it must not be in a variable whose name starts with `VITE_`, because [Vite copies those values into the public bundle](https://vite.dev/guide/env-and-mode).

`.gitignore` already excludes `.env*` and `.dev.vars*` files. Templates that end in `.example` can be committed and must not contain real values.

## Open issues

- **Abuse:** Every visitor shares one free daily allocation. `CHAT_RATE_LIMITER` in `wrangler.jsonc` allows about 8 questions per minute for each IP address, which stops bursts. Someone who keeps asking at that pace could still use up the allocation in under an hour. A bot check such as Turnstile, or a daily limit per visitor, would be the next step.
- **Model availability:** Cloudflare can withdraw a model or move it to the paid plan. If that happens, the chat stays unavailable until someone chooses another model that works on Workers Free and updates `MODEL_ID`.
- **Visitor privacy:** The page doesn't tell visitors that Cloudflare processes their messages with an AI model. See [what happens to visitors' messages](#what-happens-to-visitors-messages).
- **Accuracy:** The system prompt limits the model to the knowledge base, but it can't guarantee that. In tests on 26 December 2026, the model added Python, which isn't documented, to most answers about technologies. The list of documented skills at the end of the prompt stopped it in later tests, but nothing checks the answers before visitors see them. Run `npm run test:live` after changing the prompt, the knowledge base or the model.
