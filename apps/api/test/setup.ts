// Lets Node run the Worker's source without Wrangler: it adds the ".ts" that the
// imports leave out, and loads Markdown files as text, as wrangler.jsonc does.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    const hasNoExtension = specifier.startsWith("./") && !/\.\w+$/.test(specifier);
    return nextResolve(hasNoExtension ? `${specifier}.ts` : specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".md")) {
      return nextLoad(url, context);
    }
    const text = readFileSync(new URL(url), "utf8");
    return { format: "module", shortCircuit: true, source: `export default ${JSON.stringify(text)};` };
  },
});
