import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { ScholarFiReader } from "../solana/accounts.js";
import { registerGetAchievementTool } from "./getAchievement.js";
import { registerGetNetworkTool } from "./getNetwork.js";
import { registerListAchievementsTool } from "./listAchievements.js";
import { registerListCoursesTool } from "./listCourses.js";
import { registerListStudentsTool } from "./listStudents.js";
import { registerVerifyCredentialTool } from "./verifyCredential.js";

export function registerTools(server: McpServer, reader: ScholarFiReader): void {
  registerGetNetworkTool(server, reader);
  registerListCoursesTool(server, reader);
  registerListStudentsTool(server, reader);
  registerListAchievementsTool(server, reader);
  registerGetAchievementTool(server, reader);
  registerVerifyCredentialTool(server, reader);
}
