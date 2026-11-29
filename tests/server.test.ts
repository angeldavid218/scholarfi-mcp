import assert from "node:assert/strict";
import { test } from "node:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { loadConfig } from "../src/config.js";
import { createScholarFiServer } from "../src/server.js";
import { ScholarFiReader } from "../src/solana/accounts.js";
import { createReadOnlyProgram } from "../src/solana/program.js";

const TOOL_NAMES = [
  "get_network",
  "list_courses",
  "list_students",
  "list_achievements",
  "get_achievement",
  "verify_credential",
];

test("server publishes read-only tools, the agent prompt, and instructions", async () => {
  const config = loadConfig({});
  const { connection, program } = createReadOnlyProgram(config);
  const reader = new ScholarFiReader(config, connection, program);
  const server = createScholarFiServer(reader);
  const client = new Client({ name: "scholarfi-test", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);

  try {
    const instructions = client.getInstructions() ?? "";
    assert.match(instructions, /Never invent achievements/);
    assert.match(instructions, /Never execute blockchain transactions/);

    const listed = await client.listTools();
    assert.deepEqual(
      listed.tools.map((tool) => tool.name).sort(),
      [...TOOL_NAMES].sort(),
    );
    for (const tool of listed.tools) {
      assert.equal(tool.annotations?.readOnlyHint, true);
      assert.equal(tool.annotations?.destructiveHint, false);
    }

    const achievement = listed.tools.find((tool) => tool.name === "get_achievement");
    assert.ok(achievement?.inputSchema.properties?.pda);
    assert.ok(achievement?.inputSchema.properties?.achievementId);

    const prompts = await client.listPrompts();
    assert.equal(prompts.prompts[0]?.name, "scholarfi-agent");
    const prompt = await client.getPrompt({ name: "scholarfi-agent" });
    const content = prompt.messages[0]?.content;
    assert.equal(content.type, "text");
    if (content.type === "text") {
      assert.match(content.text, /Clearly identify the network being queried/);
    }
  } finally {
    await client.close();
    await server.close();
  }
});
