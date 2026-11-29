import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { loadConfig, publicErrorMessage } from "./config.js";
import { createScholarFiServer } from "./server.js";
import { ScholarFiReader } from "./solana/accounts.js";
import { createReadOnlyProgram } from "./solana/program.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const { connection, program } = createReadOnlyProgram(config);
  const reader = new ScholarFiReader(config, connection, program);
  const server = createScholarFiServer(reader);
  await server.connect(new StdioServerTransport());
  console.error(
    `ScholarFi MCP ready on stdio (cluster=${config.cluster}, program=${config.programId.toBase58()})`,
  );
}

main().catch((error: unknown) => {
  console.error(publicErrorMessage(error));
  process.exit(1);
});
