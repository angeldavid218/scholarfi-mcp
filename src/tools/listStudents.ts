import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PublicKey } from "@solana/web3.js";

import type { ScholarFiReader } from "../solana/accounts.js";
import { readOnlyAnnotations, runTool } from "./result.js";
import { teacherInputSchema } from "./schemas.js";

export function registerListStudentsTool(server: McpServer, reader: ScholarFiReader): void {
  server.registerTool(
    "list_students",
    {
      title: "List students",
      description:
        "Read a teacher's StudentList account. Returns whether the roster exists and the student wallet public keys stored on chain. These addresses are public account data. Does not return names or other off-chain information. exists false means the roster account was not found.",
      inputSchema: teacherInputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ teacher }) => runTool(() => reader.listStudents(new PublicKey(teacher))),
  );
}
