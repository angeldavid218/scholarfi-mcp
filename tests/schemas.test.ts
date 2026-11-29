import assert from "node:assert/strict";
import { test } from "node:test";

import { redactRpcUrl } from "../src/config.js";
import {
  achievementIdSchema,
  getAchievementQuerySchema,
  solanaAddressSchema,
} from "../src/tools/schemas.js";

const TEACHER = "Gcr2qiCVwdTWzD8JF8GBbD4QnNVHeN2WHrTh6J5ZDAtf";
const STUDENT = "2oeUVrJdQ8H983WmzYRjvLddxX11ANKf6FDQPU9j9G46";
const ACHIEVEMENT_PDA = "5W71GVeQrAXThfNmzexFk8cR6S7eFVzM5Q5eddoGEPnz";

test("rejects a public key that is not base58", () => {
  const result = solanaAddressSchema.safeParse("not-a-key");
  assert.equal(result.success, false);
});

test("rejects a non-numeric achievement id", () => {
  assert.equal(achievementIdSchema.safeParse("abc").success, false);
  assert.equal(achievementIdSchema.safeParse("-1").success, false);
  assert.equal(achievementIdSchema.safeParse("1.5").success, false);
});

test("accepts achievement id 0 and a devnet teacher public key", () => {
  assert.equal(achievementIdSchema.safeParse("0").success, true);
  assert.equal(solanaAddressSchema.safeParse(TEACHER).success, true);
  assert.equal(solanaAddressSchema.safeParse(ACHIEVEMENT_PDA).success, true);
});

test("get_achievement accepts one lookup mode", () => {
  assert.equal(getAchievementQuerySchema.safeParse({}).success, false);
  assert.equal(
    getAchievementQuerySchema.safeParse({
      pda: ACHIEVEMENT_PDA,
      teacher: TEACHER,
      student: STUDENT,
      achievementId: "0",
    }).success,
    false,
  );
  assert.equal(getAchievementQuerySchema.safeParse({ pda: ACHIEVEMENT_PDA }).success, true);
  assert.equal(
    getAchievementQuerySchema.safeParse({
      teacher: TEACHER,
      student: STUDENT,
      achievementId: "0",
    }).success,
    true,
  );
});

test("redacts query strings from RPC URLs", () => {
  assert.equal(
    redactRpcUrl("https://devnet.helius-rpc.com/?api-key=secret"),
    "https://devnet.helius-rpc.com/",
  );
});
