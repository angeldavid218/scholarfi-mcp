import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PublicKey } from "@solana/web3.js";

import type { ScholarFiReader } from "../solana/accounts.js";
import { readOnlyAnnotations, runTool } from "./result.js";
import { teacherInputSchema } from "./schemas.js";

export function registerListCoursesTool(server: McpServer, reader: ScholarFiReader): void {
  server.registerTool(
    "list_courses",
    {
      title: "List courses",
      description:
        "List Course accounts owned by a teacher on the configured ScholarFi Lite program. Returns each course id, title, active flag, and PDA from chain. An empty list means no course accounts were found. Does not create or update courses.",
      inputSchema: teacherInputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ teacher }) => runTool(() => reader.listCourses(new PublicKey(teacher))),
  );
}
