import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { publicErrorMessage } from "../config.js";

export const readOnlyAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

export function toolJson(data: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function toolError(message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ error: message }) }],
  };
}

export async function runTool(read: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    return toolJson(await read());
  } catch (error) {
    return toolError(publicErrorMessage(error));
  }
}
