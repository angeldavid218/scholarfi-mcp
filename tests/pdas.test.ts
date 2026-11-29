import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { PublicKey } from "@solana/web3.js";

import { loadIdl } from "../src/config.js";
import { findAchievementPda } from "../src/solana/pdas.js";

// Devnet register_achievement fee payer. The Lite README spells the `W` in lowercase.
const TEACHER = "Gcr2qiCVwdTWzD8JF8GBbD4QnNVHeN2WHrTh6J5ZDAtf";
const STUDENT = "2oeUVrJdQ8H983WmzYRjvLddxX11ANKf6FDQPU9j9G46";
const ACHIEVEMENT_PDA = "5W71GVeQrAXThfNmzexFk8cR6S7eFVzM5Q5eddoGEPnz";

test("achievement PDA matches the devnet account for id 0", () => {
  const idl = loadIdl();
  assert.ok(idl.address);
  const pda = findAchievementPda(
    new PublicKey(TEACHER),
    new PublicKey(STUDENT),
    0n,
    new PublicKey(idl.address),
  );
  assert.equal(pda.toBase58(), ACHIEVEMENT_PDA);
});

test("vendored IDL matches scholarfi-lite when that repo is present", () => {
  const vendored = fileURLToPath(
    new URL("../src/idl/scholarfi_lite_contracts.json", import.meta.url),
  );
  const sibling = fileURLToPath(
    new URL("../../scholarfi-lite/src/idl/scholarfi_lite_contracts.json", import.meta.url),
  );
  if (!existsSync(sibling)) return;
  assert.deepEqual(readFileSync(vendored), readFileSync(sibling));
});
