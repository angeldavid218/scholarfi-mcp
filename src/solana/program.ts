import { AnchorProvider, Program, type Idl } from "@coral-xyz/anchor";
import {
  Connection,
  PublicKey,
  type Transaction,
  type VersionedTransaction,
} from "@solana/web3.js";

import type { ScholarFiConfig } from "../config.js";

export const READ_ONLY_MESSAGE = "ScholarFi MCP is read-only and cannot sign transactions";

export type ReadOnlyWallet = {
  publicKey: PublicKey;
  signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T>;
  signAllTransactions<T extends Transaction | VersionedTransaction>(txs: T[]): Promise<T[]>;
};

export function createReadOnlyWallet(): ReadOnlyWallet {
  return {
    publicKey: PublicKey.default,
    async signTransaction<T extends Transaction | VersionedTransaction>(_tx: T): Promise<T> {
      throw new Error(READ_ONLY_MESSAGE);
    },
    async signAllTransactions<T extends Transaction | VersionedTransaction>(
      _txs: T[],
    ): Promise<T[]> {
      throw new Error(READ_ONLY_MESSAGE);
    },
  };
}

export function createReadOnlyProgram(config: ScholarFiConfig): {
  connection: Connection;
  program: Program;
} {
  const connection = new Connection(config.rpcUrl, "confirmed");
  const provider = new AnchorProvider(connection, createReadOnlyWallet(), {
    commitment: "confirmed",
  });
  const program = new Program(config.idl as Idl, provider);
  return { connection, program };
}
