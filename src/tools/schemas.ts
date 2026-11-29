import { PublicKey } from "@solana/web3.js";
import { z } from "zod";

const U64_MAX = 18446744073709551615n;

export const solanaAddressSchema = z
  .string()
  .trim()
  .refine((value) => {
    try {
      void new PublicKey(value);
      return true;
    } catch {
      return false;
    }
  }, "Invalid Solana public key");

export const achievementIdSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (!/^\d+$/.test(value)) return false;
    try {
      return BigInt(value) <= U64_MAX;
    } catch {
      return false;
    }
  }, "Achievement id must be an unsigned 64-bit integer");

export const emptyInputSchema = z.object({});

export const teacherInputSchema = z.object({
  teacher: solanaAddressSchema.describe("Teacher wallet public key (base58)"),
});

export const listAchievementsInputSchema = z.object({
  teacher: solanaAddressSchema.describe("Teacher wallet public key (base58)"),
  student: solanaAddressSchema
    .optional()
    .describe("When set, only achievements for this student public key are returned"),
});

export const getAchievementInputSchema = z.object({
  pda: solanaAddressSchema.optional().describe("Achievement account address"),
  teacher: solanaAddressSchema.optional().describe("Teacher wallet public key"),
  student: solanaAddressSchema.optional().describe("Student wallet public key"),
  achievementId: achievementIdSchema
    .optional()
    .describe("Achievement id used as a PDA seed. This id is not stored on the account."),
});

const achievementLookupMessage = "Provide pda, or teacher, student, and achievementId";

/** Field schema plus the one-of lookup rule. The tool advertises the object so clients see each field. */
export const getAchievementQuerySchema = getAchievementInputSchema.superRefine((value, ctx) => {
  const hasIdParts =
    value.teacher !== undefined || value.student !== undefined || value.achievementId !== undefined;
  const byId =
    value.teacher !== undefined && value.student !== undefined && value.achievementId !== undefined;
  if ((value.pda !== undefined && hasIdParts) || (value.pda === undefined && !byId)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: achievementLookupMessage,
    });
  }
});

export const verifyCredentialInputSchema = z.object({
  teacher: solanaAddressSchema.describe("Teacher wallet public key (base58)"),
  student: solanaAddressSchema.describe("Student wallet public key (base58)"),
  achievementId: achievementIdSchema.describe(
    "Achievement id used as a PDA seed. Verification fails when that account is missing.",
  ),
});
