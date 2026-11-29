import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { PublicKey } from "@solana/web3.js";

import type { ScholarFiReader } from "../solana/accounts.js";
import { readOnlyAnnotations, runTool } from "./result.js";
import { verifyCredentialInputSchema } from "./schemas.js";

export function registerVerifyCredentialTool(server: McpServer, reader: ScholarFiReader): void {
  server.registerTool(
    "verify_credential",
    {
      title: "Verify credential",
      description:
        "Verify an academic credential by deriving the achievement PDA from teacher, student, and achievement id, then reading that account. verified is true only when the account exists and its teacher and student match the inputs. Otherwise verified is false with reason account_not_found or account_mismatch. Does not sign or send a transaction.",
      inputSchema: verifyCredentialInputSchema,
      annotations: readOnlyAnnotations,
    },
    async ({ teacher, student, achievementId }) =>
      runTool(() =>
        reader.verifyCredential(
          new PublicKey(teacher),
          new PublicKey(student),
          BigInt(achievementId),
        ),
      ),
  );
}
