import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { loadInstructions } from "./config.js";
import type { ScholarFiReader } from "./solana/accounts.js";
import { registerTools } from "./tools/register.js";

export function createScholarFiServer(
  reader: ScholarFiReader,
  instructions = loadInstructions(),
): McpServer {
  const server = new McpServer(
    { name: "scholarfi", version: "0.1.0" },
    { instructions },
  );

  registerTools(server, reader);
  server.registerPrompt(
    "scholarfi-agent",
    {
      title: "ScholarFi Agent",
      description:
        "Guidance for reading and explaining ScholarFi Lite achievements. Use tools for every on-chain claim and do not invent records.",
    },
    async () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: instructions,
          },
        },
      ],
    }),
  );

  return server;
}
