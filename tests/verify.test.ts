import assert from "node:assert/strict";
import { test } from "node:test";

import { PublicKey } from "@solana/web3.js";

import { loadConfig, loadIdl } from "../src/config.js";
import { ScholarFiReader, mapAchievementKind, verifyCredential } from "../src/solana/accounts.js";
import { READ_ONLY_MESSAGE, createReadOnlyProgram, createReadOnlyWallet } from "../src/solana/program.js";

const teacher = new PublicKey("Gcr2qiCVwdTWzD8JF8GBbD4QnNVHeN2WHrTh6J5ZDAtf");
const student = new PublicKey("2oeUVrJdQ8H983WmzYRjvLddxX11ANKf6FDQPU9j9G46");
const expectedPda = "5W71GVeQrAXThfNmzexFk8cR6S7eFVzM5Q5eddoGEPnz";

function programId(): PublicKey {
  const idl = loadIdl();
  assert.ok(idl.address);
  return new PublicKey(idl.address);
}

test("verify_credential is false when the fetch reports no account", async () => {
  const result = await verifyCredential({
    cluster: "devnet",
    programId: programId(),
    teacher,
    student,
    achievementId: 0n,
    fetchAchievement: async () => null,
  });

  assert.equal(result.verified, false);
  assert.equal(result.reason, "account_not_found");
  assert.equal(result.pda, expectedPda);
  assert.equal(result.cluster, "devnet");
  assert.equal(result.achievement, undefined);
});

test("verify_credential is true only when the decoded teacher and student match", async () => {
  let titleLookups = 0;
  const result = await verifyCredential({
    cluster: "devnet",
    programId: programId(),
    teacher,
    student,
    achievementId: 0n,
    fetchAchievement: async () => ({
      teacher,
      student,
      title: "Quick achievement",
      kind: "token",
      courseId: "1",
    }),
    courseTitle: async () => {
      titleLookups += 1;
      return "Algebra";
    },
  });

  assert.equal(result.verified, true);
  assert.equal(result.reason, undefined);
  assert.equal(result.achievement?.title, "Quick achievement");
  assert.equal(result.achievement?.kind, "token");
  assert.equal(result.achievement?.courseId, "1");
  assert.equal(result.achievement?.courseTitle, "Algebra");
  assert.equal(titleLookups, 1);
  assert.equal(result.programId, programId().toBase58());
});

test("verify_credential is false when the account teacher or student differs", async () => {
  const result = await verifyCredential({
    cluster: "devnet",
    programId: programId(),
    teacher,
    student,
    achievementId: 0n,
    fetchAchievement: async () => ({
      teacher: programId(),
      student,
      title: "Quick achievement",
      kind: "token",
      courseId: null,
    }),
    courseTitle: async () => {
      throw new Error("course title must not be read for a mismatched account");
    },
  });

  assert.equal(result.verified, false);
  assert.equal(result.reason, "account_mismatch");
  assert.equal(result.achievement, undefined);
});

test("maps on-chain achievement types without collapsing them", () => {
  assert.equal(mapAchievementKind({ token: {} }), "token");
  assert.equal(mapAchievementKind({ nft: {} }), "nft");
  assert.equal(mapAchievementKind("Token"), "token");
  assert.throws(() => mapAchievementKind("unknown"), /unknown achievement type/);
});

test("read-only wallet refuses to sign", async () => {
  const wallet = createReadOnlyWallet();
  await assert.rejects(() => wallet.signTransaction({} as never), new RegExp(READ_ONLY_MESSAGE));
  await assert.rejects(
    () => wallet.signAllTransactions([{} as never]),
    new RegExp(READ_ONLY_MESSAGE),
  );
});

test("reader binds achievement, course, and studentList accounts", () => {
  const config = loadConfig({});
  const { connection, program } = createReadOnlyProgram(config);
  assert.equal(connection.rpcEndpoint, config.rpcUrl);
  assert.doesNotThrow(() => new ScholarFiReader(config, connection, program));
});
