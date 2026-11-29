import type { ScholarFiReader } from "../solana/accounts.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readOnlyAnnotations, runTool } from "./result.js";
import { emptyInputSchema } from "./schemas.js";

export function registerGetNetworkTool(server: McpServer, reader: ScholarFiReader): void {
  server.registerTool(
    "get_network",
    {
      title: "Get network",
      description:
        "Report the Solana cluster, ScholarFi program id, and whether that program account exists and is executable. Call this so answers name the network being queried. Read-only.",
      inputSchema: emptyInputSchema,
      annotations: readOnlyAnnotations,
    },
    async () => runTool(() => reader.getNetwork()),
  );
}
