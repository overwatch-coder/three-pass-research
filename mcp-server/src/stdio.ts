#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadLocalEnv } from "./env.js";
import { createResearchMcpServer } from "./server.js";

loadLocalEnv();

async function main(): Promise<void> {
  const server = createResearchMcpServer({
    onSaveSvg: async (filePath, svg) => {
      const resolved = path.resolve(filePath);
      await writeFile(resolved, svg, "utf-8");
      return resolved;
    },
  });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("three-pass-research-mcp running on stdio");
}

main().catch((err) => {
  console.error("Fatal error in stdio MCP server:", err);
  process.exit(1);
});
