# ScholarFi MCP

Read-only [Model Context Protocol](https://modelcontextprotocol.io) server for ScholarFi Lite achievements on Solana. Clients ask in natural language. The server answers by reading `Achievement`, `Course`, and `StudentList` accounts. It never signs or sends a transaction.

The account layout and PDA seeds match the ScholarFi Lite program (`7JTpTv6ftwRJwyXasGjU7L1swFnrizKh7nEeHnSbVMbs` on devnet). `src/idl/scholarfi_lite_contracts.json` is a copy of that program's IDL. Replace it when the program IDL changes.

Agent guidance lives in [instructions.md](instructions.md) and is sent to the client as the server instructions and the `scholarfi-agent` prompt.

## Tools

| Tool | What it reads |
| --- | --- |
| `get_network` | Cluster, program id, and whether the program account is executable |
| `list_courses` | Course accounts for a teacher |
| `list_students` | A teacher's student-list PDA and the public student addresses on it |
| `list_achievements` | Achievement accounts for a teacher, with an optional student filter |
| `get_achievement` | One achievement by PDA, or by teacher, student, and achievement id |
| `verify_credential` | Whether that derived account exists and matches the teacher and student |

Achievement ids are not stored on the account. Listing returns the PDA and does not guess an id. Every result names the cluster and program id. A missing account is `found: false` or `verified: false`, not a made-up record. Student results are wallet public keys already stored on chain.

## Evidence functionality

Clients can ask in natural language and get answers grounded in on-chain accounts. Typical flows:

1. **Identify the network** — `get_network` reports the cluster (e.g. devnet), program id, and that the program is executable.
2. **List evidence** — `list_achievements` returns issued achievements for a teacher (title, kind, course, student, PDA, explorer URL).
3. **Verify a credential** — `verify_credential` derives the achievement PDA from teacher, student, and achievement id. It returns `verified: true` only when that account exists and matches; otherwise `verified: false` with `account_not_found` or `account_mismatch`.

Example prompts clients can send:

- “What Solana network and program is ScholarFi using?”
- “List the achievements issued by teacher `Gcr2…ZDAtf`.”
- “Does achievement id `999` exist for this teacher and student?”

The server never invents records. A missing id is reported as not found, not as a fabricated achievement.

## Any client can connect

ScholarFi MCP is a standard MCP server. Any MCP-compatible client (Cursor, Claude Desktop, custom agents, IDEs) can connect over the same protocol and use the same tools. The client speaks natural language; the server reads Solana.

```mermaid
flowchart LR
  subgraph clients [MCP clients]
    C1[Cursor]
    C2[Claude Desktop]
    C3[Custom agent]
  end
  MCP[ScholarFi MCP]
  SOL[Solana RPC<br/>Achievement / Course / StudentList]
  C1 --> MCP
  C2 --> MCP
  C3 --> MCP
  MCP -->|"read-only tools"| SOL
```

One program, one tool surface, many frontends — without each client reimplementing PDA derivation or account decoding.

## Roadmap

- **Natural-language Actions & Blinks** — teachers will be able to create achievements and related on-chain actions by describing them in plain language. The agent will prepare Solana Actions / Blinks so teachers do not have to enter everything directly in the ScholarFi UI or craft transactions by hand. The MCP server today remains read-only; write flows are planned for this path.

## Setup

```bash
npm install
cp .env.example .env
npm test
npm run build
```

`SOLANA_CLUSTER` defaults to `devnet`. `SOLANA_RPC_URL` defaults to `https://api.devnet.solana.com`. `SCHOLARFI_PROGRAM_ID` defaults to the address in the IDL.

## Cursor

Build first, then add the server with the working directory set to this repo:

```json
{
  "mcpServers": {
    "scholarfi": {
      "command": "node",
      "args": ["dist/index.js"],
      "env": { "SOLANA_CLUSTER": "devnet" }
    }
  }
}
```

For local development without a build step, use `npm run dev` (`node --env-file-if-exists=.env --import tsx src/index.ts`). Logs go to stderr. Stdout is reserved for the MCP protocol.
