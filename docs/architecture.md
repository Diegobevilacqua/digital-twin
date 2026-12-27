# Architecture

This repository contains the foundation of the project: a web page, an API with two endpoints and the first version of the knowledge base. The chat doesn't work yet and nothing is deployed. Anything marked "planned" below hasn't been built.

## Components

| Component | Location | Today | Planned |
| --- | --- | --- | --- |
| Web app | `apps/web` | A React page with the photo, name and chat. | Show answers from the chat. Hosted on Cloudflare Pages. |
| API | `apps/api` | A Cloudflare Worker with the two endpoints described below. It only runs locally. | Call the language model and return its answer. Hosted on Cloudflare Workers. |
| Knowledge base | `knowledge` | Markdown files about the owner's profile, experience, skills, education and projects. No code reads them. | Bundled into the Worker. |
| Language model | Outside the repository | Not integrated. The ID is set in `apps/api/src/config.ts`, but no code calls it. | `google/gemma-4-31b-it:free` through OpenRouter. |

### Where the page gets its content

- **Profile text:** Everything the page says about the person comes from `apps/web/src/content/profile.ts`. That includes the page title and description, which `apps/web/vite.config.ts` writes into `index.html` at build time because link previews don't run JavaScript.
- **Photo and CV:** These are optional files in `apps/web/src/assets`. Vite looks for them at build time, so the page never points to a file that doesn't exist.
- **Chat status:** `chatStatus` in `apps/web/src/content/chat.ts` decides whether the page presents the chat as "coming soon" or "online". It should change once the chat gives real answers.

Nothing on the page comes from `knowledge/`, so both places need updating when the profile changes.

## Request flow

### Today, in local development

1. The browser loads the page from the Vite dev server at `http://localhost:5173`.
2. Sending a message makes a `POST` request to `/api/chat` on the same origin.
3. Vite forwards requests under `/api` to the Worker at `http://127.0.0.1:8787`.
4. The Worker replies with `501` and doesn't read the message.
5. The page shows the message from that reply. If the Worker is down or the reply isn't in the expected format, the page shows a general error. It never makes up an answer.

The Worker's address is written as `127.0.0.1` in both configurations because `localhost` can resolve to an IPv6 address on Windows, where the Worker isn't listening.

### Planned, in production

1. The browser loads the static page from Cloudflare Pages.
2. The page posts the visitor's message to the API. How the request reaches the Worker is an [open decision](#open-decision-connecting-pages-to-the-worker).
3. The Worker validates the message and applies the abuse protection, which hasn't been chosen yet.
4. The Worker adds the bundled knowledge files to the message and calls OpenRouter with its secret key.
5. The Worker returns the answer, or an error if the model is unavailable or the free quota has run out.

## Endpoint contract

Every response is JSON with `Content-Type: application/json`. Paths must match exactly, and query strings are ignored.

| Request | Status | Error code |
| --- | --- | --- |
| `GET /api/health` | `200` | None |
| `POST /api/chat` | `501` | `not_implemented` |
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

A placeholder until the chat is built. Returns `501`:

```json
{
  "error": {
    "code": "not_implemented",
    "message": "Chat functionality has not been implemented yet."
  }
}
```

The page sends `{ "message": "<the visitor's question>" }` as JSON. The Worker doesn't read, log or store the request body, so this format isn't enforced yet. The request and success formats will be defined here when the chat is built.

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

The API sends no CORS headers. Local requests are same-origin because they go through the Vite proxy, and production depends on the open decision below.

## How the project rules shape the design

### The project must cost $0 to run

- Hosting is limited to the free plans of Cloudflare Pages and Cloudflare Workers.
- The only model is `google/gemma-4-31b-it:free`, and there is never a paid fallback. See [the rules for calling the model](#rules-for-calling-the-model).
- There is no database or vector database. Planned: the Markdown files in `knowledge/` are bundled into the Worker at build time, so updating them means building and deploying the Worker again. `knowledge/projects/_template.md` is only a form for new projects and should be left out in that step.

These are the free limits that matter most, taken from the official pages on 26 December 2026:

| Service | Free limit | Source |
| --- | --- | --- |
| OpenRouter `:free` models, for accounts that have bought fewer than 10 credits | 20 requests per minute and 50 per day | [OpenRouter limits](https://openrouter.ai/docs/api/reference/limits) |
| Cloudflare Workers | 100,000 requests per day and 10 ms of CPU time per request | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Cloudflare Pages | Requests for static files are free and unlimited | [Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/) |

### Rules for calling the model

These rules were checked against OpenRouter's documentation on 26 December 2026. On that date, `google/gemma-4-31b-it:free` was in the [public model list](https://openrouter.ai/api/v1/models) at price 0, and the same ID without `:free` was a paid model.

**What protects the project today:** No code calls a model and there is no API key. The model ID is a constant in `apps/api/src/config.ts`, and an ID that doesn't end in `:free` fails the type check and the build.

**What the integration has to do:** A free model ID isn't enough on its own, so the code that calls OpenRouter must follow these rules.

1. **Always send `model`, set to `MODEL_ID`.** If it's missing, OpenRouter [uses the account's default model](https://openrouter.ai/docs/api/reference/overview).
2. **Never send a list of `models` or use a router such as `openrouter/auto`.** Either can end up on a paid model, and the request is then billed at that model's price ([fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks#pricing), [auto router](https://openrouter.ai/docs/guides/routing/routers/auto-router#pricing)).
3. **Set `provider.max_price` to 0 for `prompt`, `completion` and `request`.** OpenRouter then [doesn't run the request](https://openrouter.ai/docs/guides/routing/provider-selection#max-price) if every provider costs more. This matters even with a free model, because OpenRouter [keeps using a model after its price changes](https://openrouter.ai/pricing) and charges the new price. Test it with the real account before relying on it: the pricing page says the Free plan doesn't include "preferred vendor selections", and doesn't say whether that covers this setting.
4. **Use no paid extras.** Web search and some other add-ons are [charged even with a free model](https://openrouter.ai/docs/guides/routing/model-variants/free). They can also be [turned on for the whole account](https://openrouter.ai/docs/guides/features/plugins#default-plugin-settings), so they must stay off in the OpenRouter settings as well as in the code.
5. **Never try another model.** If the model is [rate-limited or down](https://openrouter.ai/docs/api/reference/errors-and-debugging) (`429`, `502`, `503`) or [has been withdrawn](https://openrouter.ai/pricing) (`404`), the API returns an error and the page says the chat is unavailable. OpenRouter [doesn't switch a `:free` ID to the paid model](https://openrouter.ai/docs/guides/routing/model-variants) by itself.

**How to set up the account:** Add no credits, save no payment method and leave automatic top-up off. OpenRouter [takes the cost of each request from credits bought in advance](https://openrouter.ai/docs/faq), and requests that could reach a paid model [fail with `402`](https://openrouter.ai/docs/guides/routing/model-variants/free) when the account can't cover them. New accounts get a [small free allowance](https://openrouter.ai/docs/faq), so a paid request could still go through until that runs out.

### No secrets in the browser or in Git

No key exists or is needed today. When the chat is built:

- The OpenRouter key will live only in the Worker: in `apps/api/.dev.vars` for local development, and as a [Worker secret](https://developers.cloudflare.com/workers/configuration/secrets/) in production.
- The key must never be in a variable whose name starts with `VITE_`, because [Vite copies those values into the public bundle](https://vite.dev/guide/env-and-mode).
- The browser will only call this project's API, never OpenRouter.

`.gitignore` already excludes `.env*` and `.dev.vars*` files. Templates that end in `.example` can be committed and must not contain real values.

## Open decision: connecting Pages to the Worker

Pages and Workers get separate free hostnames, under `pages.dev` and `workers.dev`. In production the page and the API would be on different origins, so one of these is needed before deploying:

| Option | How it works | What to consider |
| --- | --- | --- |
| Proxy on the Pages side | A small Pages Function receives `/api/*` and passes it to the Worker through a [service binding](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings). | The browser stays on one origin, as it does locally. Requests to the Function count toward the Workers daily limit. |
| CORS on the Worker | The page calls the `workers.dev` address and the Worker allows the Pages origin. | No extra component, but the web app needs the API address at build time and the Worker needs a list of allowed origins. |

A `_redirects` file can't do this job, because [Pages only proxies to paths on the same site](https://developers.cloudflare.com/pages/configuration/redirects/#proxying).

## Open issues

- **Abuse:** The chat endpoint will be public and every visitor will share one free OpenRouter quota, so a single person or bot could use it up for everyone. It needs protection before the chat goes live, such as a message length limit, a limit per visitor or a bot check.
- **Model availability:** Free model variants can be changed or withdrawn. If that happens, the chat stays unavailable until someone chooses another free model and updates `MODEL_ID`.
- **Visitor privacy:** Messages will be sent to OpenRouter and a model provider, each with its own [data retention policy](https://openrouter.ai/docs/guides/privacy/provider-logging). The page should tell visitors this before they use the chat.
