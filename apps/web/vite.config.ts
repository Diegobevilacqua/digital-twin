import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { profile } from "./src/content/profile.ts";

// Puts the name and headline from profile.ts in index.html. React can't do this,
// because link previews and some search engines don't run JavaScript.
const profileInHtml: Plugin = {
  name: "profile-in-html",
  transformIndexHtml: (html) =>
    html
      .replace("{{name}}", () => escapeHtml(profile.name))
      .replace("{{headline}}", () => escapeHtml(profile.headline)),
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default defineConfig({
  plugins: [react(), profileInHtml],
  server: {
    proxy: {
      // The local Worker. The address must match "dev" in apps/api/wrangler.jsonc.
      "/api": "http://127.0.0.1:8787",
    },
  },
});
