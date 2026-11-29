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
