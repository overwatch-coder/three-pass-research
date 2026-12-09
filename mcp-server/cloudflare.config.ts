import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "three-pass-research-mcp",
    compatibilityDate: "2026-11-10",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    domains: ["research-mcp.overwatchinc.me"],
    env: {
      OPENALEX_EMAIL: bindings.secret(),
      CROSSREF_MAILTO: bindings.secret(),
      SEMANTIC_SCHOLAR_API_KEY: bindings.secret(),
      NCBI_API_KEY: bindings.secret(),
      OPENALEX_API_KEY: bindings.text(""),
      OPENAI_APPS_CHALLENGE: bindings.text("_3XlEFxvUBTr20pRBNPZdFYUatciQphLfu-KAHCEW5s"),
    },
  },
});
