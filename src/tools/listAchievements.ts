import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PublicKey } from "@solana/web3.js";

import type { ScholarFiReader } from "../solana/accounts.js";
import { readOnlyAnnotations, runTool } from "./result.js";
import { listAchievementsInputSchema } from "./schemas.js";

export function registerListAchievementsTool(server: McpServer, reader: ScholarFiReader): void {
  server.registerTool(
    "list_achievements",
    {
      title: "List achievements",
      description:
        "List Achievement accounts for a teacher, optionally filtered to one student public key. Returns the on-chain title, token or nft kind, optional course id and title, student public key, and achievement PDA. Achievement ids are not stored on the account and are not guessed. An empty list means no matching accounts were found. Does not invent records.",
      inputSchema: listAchievementsInputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ teacher, student }) =>
      runTool(() =>
        reader.listAchievements(
          new PublicKey(teacher),
          student ? new PublicKey(student) : undefined,
        ),
      ),
  );
}
