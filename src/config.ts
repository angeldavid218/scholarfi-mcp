import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import type { Idl } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";

const DEFAULT_CLUSTER = "devnet";
const DEFAULT_RPC_URL = "https://api.devnet.solana.com";

export type ScholarFiIdl = Idl & { address?: string };

export type ScholarFiConfig = {
  cluster: string;
  rpcUrl: string;
  programId: PublicKey;
  idl: ScholarFiIdl;
};

export function idlFilePath(): string {
  return fileURLToPath(new URL("./idl/scholarfi_lite_contracts.json", import.meta.url));
}

export function instructionsFilePath(): string {
  return fileURLToPath(new URL("../instructions.md", import.meta.url));
}

export function loadIdl(path = idlFilePath()): ScholarFiIdl {
  return JSON.parse(readFileSync(path, "utf8")) as ScholarFiIdl;
}

export function loadInstructions(path = instructionsFilePath()): string {
  return readFileSync(path, "utf8").trim();
}

/**
 * Drops query strings and fragments so an RPC API key is not returned to the client.
 */
export function redactRpcUrl(rpcUrl: string): string {
  try {
    const url = new URL(rpcUrl);
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    const query = rpcUrl.indexOf("?");
    return query === -1 ? rpcUrl : rpcUrl.slice(0, query);
  }
}

export function publicErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/https?:\/\/[^\s)]+/g, (url) => redactRpcUrl(url));
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ScholarFiConfig {
  const idl = loadIdl();
  const cluster = env.SOLANA_CLUSTER?.trim() || DEFAULT_CLUSTER;
  const rpcUrl = env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC_URL;
  const programIdRaw = env.SCHOLARFI_PROGRAM_ID?.trim() || idl.address;
  if (!programIdRaw) {
    throw new Error("IDL is missing address and SCHOLARFI_PROGRAM_ID is unset");
  }

  let programId: PublicKey;
  try {
    programId = new PublicKey(programIdRaw);
  } catch {
    throw new Error(`Invalid SCHOLARFI_PROGRAM_ID: ${programIdRaw}`);
  }

  return {
    cluster,
    rpcUrl,
    programId,
    idl: { ...idl, address: programId.toBase58() },
  };
}
