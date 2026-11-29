import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PublicKey } from "@solana/web3.js";

import type { ScholarFiReader } from "../solana/accounts.js";
import { readOnlyAnnotations, runTool, toolError } from "./result.js";
import { getAchievementInputSchema, getAchievementQuerySchema } from "./schemas.js";

export function registerGetAchievementTool(server: McpServer, reader: ScholarFiReader): void {
  server.registerTool(
    "get_achievement",
    {
      title: "Get achievement",
      description:
        "Fetch one Achievement account by its PDA, or by teacher, student, and achievement id. Returns found false when that account does not exist. Does not invent a record and does not send a transaction.",
      inputSchema: getAchievementInputSchema,
      annotations: readOnlyAnnotations,
    },
    async (args) => {
      const parsed = getAchievementQuerySchema.safeParse(args);
      if (!parsed.success) {
        return toolError(parsed.error.issues.map((issue) => issue.message).join("; "));
      }
      return runTool(async () => {
        if (parsed.data.pda) {
          return reader.getAchievementByPda(new PublicKey(parsed.data.pda));
        }
        const { teacher, student, achievementId } = parsed.data;
        if (!teacher || !student || achievementId === undefined) {
          throw new Error("Provide pda, or teacher, student, and achievementId");
        }
        return reader.getAchievementById(
          new PublicKey(teacher),
          new PublicKey(student),
          BigInt(achievementId),
        );
      });
    },
  );
}
