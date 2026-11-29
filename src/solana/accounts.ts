import type { Program } from "@coral-xyz/anchor";
import type { GetProgramAccountsFilter } from "@solana/web3.js";
import { PublicKey, type Connection } from "@solana/web3.js";

import { redactRpcUrl, type ScholarFiConfig } from "../config.js";
import {
  ACHIEVEMENT_STUDENT_OFFSET,
  ACHIEVEMENT_TEACHER_OFFSET,
  COURSE_TEACHER_OFFSET,
  findAchievementPda,
  findCoursePda,
  findStudentListPda,
} from "./pdas.js";

export type AchievementKind = "token" | "nft";

export type NetworkStatus = {
  cluster: string;
  programId: string;
  rpcUrl: string;
  slot: number;
  programExists: boolean;
  executable: boolean;
};

export type CourseRecord = {
  courseId: string;
  title: string;
  active: boolean;
  pda: string;
  explorerUrl: string;
};

export type StudentListRecord = {
  cluster: string;
  programId: string;
  teacher: string;
  studentListPda: string;
  explorerUrl: string;
  exists: boolean;
  count: number;
  students: string[];
};

export type AchievementRecord = {
  pda: string;
  student: string;
  teacher: string;
  title: string;
  kind: AchievementKind;
  courseId: string | null;
  courseTitle: string | null;
  explorerUrl: string;
};

export type AchievementListRecord = {
  cluster: string;
  programId: string;
  teacher: string;
  student: string | null;
  count: number;
  achievements: AchievementRecord[];
};

export type CourseListRecord = {
  cluster: string;
  programId: string;
  teacher: string;
  count: number;
  courses: CourseRecord[];
};

export type GetAchievementResult = {
  cluster: string;
  programId: string;
  pda: string;
  found: boolean;
  achievement?: AchievementRecord;
};

export type VerifyCredentialReason = "account_not_found" | "account_mismatch";

export type VerifyCredentialResult = {
  cluster: string;
  programId: string;
  teacher: string;
  student: string;
  achievementId: string;
  pda: string;
  explorerUrl: string;
  verified: boolean;
  reason?: VerifyCredentialReason;
  achievement?: {
    title: string;
    kind: AchievementKind;
    courseId: string | null;
    courseTitle: string | null;
  };
};

export type FetchedAchievement = {
  student: PublicKey;
  teacher: PublicKey;
  title: string;
  kind: AchievementKind;
  courseId: string | null;
};

type RawAchievement = {
  student: PublicKey;
  teacher: PublicKey;
  title: string;
  achievementType: unknown;
  courseId?: unknown;
};

type RawCourse = {
  teacher: PublicKey;
  courseId: unknown;
  title: string;
  active: boolean;
};

type RawStudentList = {
  teacher: PublicKey;
  students?: unknown;
};

type AccountClient<T> = {
  all: (
    filters?: GetProgramAccountsFilter[],
  ) => Promise<Array<{ publicKey: PublicKey; account: T }>>;
  fetchNullable: (address: PublicKey) => Promise<T | null>;
};

export function explorerAddressUrl(address: string, cluster: string): string {
  const base = `https://explorer.solana.com/address/${address}`;
  if (cluster === "mainnet-beta" || cluster === "mainnet") return base;
  return `${base}?cluster=${encodeURIComponent(cluster)}`;
}

export function mapAchievementKind(value: unknown): AchievementKind {
  if (typeof value === "string") {
    const normalized = value.toLowerCase();
    if (normalized === "token") return "token";
    if (normalized === "nft") return "nft";
  } else if (value && typeof value === "object") {
    if ("token" in value || "Token" in value) return "token";
    if ("nft" in value || "Nft" in value) return "nft";
  }
  throw new Error("Achievement account has an unknown achievement type");
}

export function toBigInt(value: unknown): bigint | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isInteger(value)) return null;
    return BigInt(value);
  }
  if (typeof value === "string" && /^\d+$/.test(value)) return BigInt(value);
  if (typeof value === "object" && value !== null && "toString" in value) {
    const text = (value as { toString(): string }).toString();
    if (/^\d+$/.test(text)) return BigInt(text);
  }
  return null;
}

function accountClient<T>(program: Program, name: string): AccountClient<T> {
  const namespace = program.account as unknown as Record<string, AccountClient<T> | undefined>;
  const client = namespace[name];
  if (!client) {
    throw new Error(`IDL is missing the ${name} account`);
  }
  return client;
}

function chainIdentity(config: ScholarFiConfig): { cluster: string; programId: string } {
  return { cluster: config.cluster, programId: config.programId.toBase58() };
}

export function assessCredential(
  account: { teacher: PublicKey; student: PublicKey } | null,
  expectedTeacher: PublicKey,
  expectedStudent: PublicKey,
): { verified: true } | { verified: false; reason: VerifyCredentialReason } {
  if (!account) return { verified: false, reason: "account_not_found" };
  if (!account.teacher.equals(expectedTeacher) || !account.student.equals(expectedStudent)) {
    return { verified: false, reason: "account_mismatch" };
  }
  return { verified: true };
}

export async function verifyCredential(params: {
  cluster: string;
  programId: PublicKey;
  teacher: PublicKey;
  student: PublicKey;
  achievementId: bigint;
  fetchAchievement: (pda: PublicKey) => Promise<FetchedAchievement | null>;
  courseTitle?: (teacher: PublicKey, courseId: string) => Promise<string | null>;
}): Promise<VerifyCredentialResult> {
  const pda = findAchievementPda(
    params.teacher,
    params.student,
    params.achievementId,
    params.programId,
  );
  const account = await params.fetchAchievement(pda);
  const verdict = assessCredential(account, params.teacher, params.student);
  const base: VerifyCredentialResult = {
    cluster: params.cluster,
    programId: params.programId.toBase58(),
    teacher: params.teacher.toBase58(),
    student: params.student.toBase58(),
    achievementId: params.achievementId.toString(),
    pda: pda.toBase58(),
    explorerUrl: explorerAddressUrl(pda.toBase58(), params.cluster),
    verified: verdict.verified,
  };

  if (!verdict.verified) {
    return { ...base, verified: false, reason: verdict.reason };
  }
  if (!account) {
    return { ...base, verified: false, reason: "account_not_found" };
  }

  const courseTitle =
    account.courseId !== null && params.courseTitle
      ? await params.courseTitle(account.teacher, account.courseId)
      : null;

  return {
    ...base,
    verified: true,
    achievement: {
      title: account.title,
      kind: account.kind,
      courseId: account.courseId,
      courseTitle,
    },
  };
}

export class ScholarFiReader {
  private readonly achievements: AccountClient<RawAchievement>;
  private readonly courses: AccountClient<RawCourse>;
  private readonly studentLists: AccountClient<RawStudentList>;

  constructor(
    private readonly config: ScholarFiConfig,
    private readonly connection: Connection,
    program: Program,
  ) {
    this.achievements = accountClient<RawAchievement>(program, "achievement");
    this.courses = accountClient<RawCourse>(program, "course");
    this.studentLists = accountClient<RawStudentList>(program, "studentList");
  }

  async getNetwork(): Promise<NetworkStatus> {
    const slot = await this.connection.getSlot(this.connection.commitment);
    const info = await this.connection.getAccountInfo(this.config.programId);
    return {
      ...chainIdentity(this.config),
      rpcUrl: redactRpcUrl(this.connection.rpcEndpoint),
      slot,
      programExists: info !== null,
      executable: info?.executable ?? false,
    };
  }

  async listCourses(teacher: PublicKey): Promise<CourseListRecord> {
    const rows = await this.courses.all([
      { memcmp: { offset: COURSE_TEACHER_OFFSET, bytes: teacher.toBase58() } },
    ]);

    const courses = rows
      .map((row) => this.toCourseRecord(row.publicKey, row.account))
      .sort((a, b) => compareDecimal(a.courseId, b.courseId));

    return {
      ...chainIdentity(this.config),
      teacher: teacher.toBase58(),
      count: courses.length,
      courses,
    };
  }

  async listStudents(teacher: PublicKey): Promise<StudentListRecord> {
    const studentListPda = findStudentListPda(teacher, this.config.programId);
    const info = await this.connection.getAccountInfo(studentListPda);
    const base: StudentListRecord = {
      ...chainIdentity(this.config),
      teacher: teacher.toBase58(),
      studentListPda: studentListPda.toBase58(),
      explorerUrl: explorerAddressUrl(studentListPda.toBase58(), this.config.cluster),
      exists: false,
      count: 0,
      students: [],
    };
    if (!info) return base;

    if (!info.owner.equals(this.config.programId)) {
      throw new Error("Student list address is not owned by the ScholarFi program");
    }

    const account = await this.studentLists.fetchNullable(studentListPda);
    if (!account) return base;
    if (!account.teacher.equals(teacher)) {
      throw new Error("Student list account does not belong to this teacher");
    }

    const students = parseStudents(account.students);
    return {
      ...base,
      exists: true,
      count: students.length,
      students: students.map((student) => student.toBase58()),
    };
  }

  async listAchievements(
    teacher: PublicKey,
    student?: PublicKey,
  ): Promise<AchievementListRecord> {
    const filters: GetProgramAccountsFilter[] = [
      { memcmp: { offset: ACHIEVEMENT_TEACHER_OFFSET, bytes: teacher.toBase58() } },
    ];
    if (student) {
      filters.push({ memcmp: { offset: ACHIEVEMENT_STUDENT_OFFSET, bytes: student.toBase58() } });
    }

    const [rows, courseList] = await Promise.all([
      this.achievements.all(filters),
      this.listCourses(teacher),
    ]);
    const titles = new Map(courseList.courses.map((course) => [course.courseId, course.title]));

    const achievements = rows
      .map((row) => this.toAchievementRecord(row.publicKey, row.account, titles))
      .sort((a, b) => a.title.localeCompare(b.title, "es"));

    return {
      ...chainIdentity(this.config),
      teacher: teacher.toBase58(),
      student: student?.toBase58() ?? null,
      count: achievements.length,
      achievements,
    };
  }

  async getAchievementByPda(pda: PublicKey): Promise<GetAchievementResult> {
    const account = await this.fetchAchievement(pda);
    return this.achievementResult(pda, account);
  }

  async getAchievementById(
    teacher: PublicKey,
    student: PublicKey,
    achievementId: bigint,
  ): Promise<GetAchievementResult> {
    const pda = findAchievementPda(teacher, student, achievementId, this.config.programId);
    return this.getAchievementByPda(pda);
  }

  async verifyCredential(
    teacher: PublicKey,
    student: PublicKey,
    achievementId: bigint,
  ): Promise<VerifyCredentialResult> {
    return verifyCredential({
      cluster: this.config.cluster,
      programId: this.config.programId,
      teacher,
      student,
      achievementId,
      fetchAchievement: (pda) => this.fetchAchievement(pda),
      courseTitle: (courseTeacher, courseId) => this.courseTitle(courseTeacher, courseId),
    });
  }

  private async fetchAchievement(pda: PublicKey): Promise<FetchedAchievement | null> {
    const account = await this.achievements.fetchNullable(pda);
    if (!account) return null;
    const courseId = toBigInt(account.courseId);
    return {
      student: new PublicKey(account.student),
      teacher: new PublicKey(account.teacher),
      title: account.title?.trim() ?? "",
      kind: mapAchievementKind(account.achievementType),
      courseId: courseId?.toString() ?? null,
    };
  }

  private async courseTitle(teacher: PublicKey, courseId: string): Promise<string | null> {
    const pda = findCoursePda(teacher, courseId, this.config.programId);
    const account = await this.courses.fetchNullable(pda);
    if (!account) return null;
    return account.title?.trim() ?? "";
  }

  private async achievementResult(
    pda: PublicKey,
    account: FetchedAchievement | null,
  ): Promise<GetAchievementResult> {
    const base: GetAchievementResult = {
      ...chainIdentity(this.config),
      pda: pda.toBase58(),
      found: account !== null,
    };
    if (!account) return base;

    const courseTitle =
      account.courseId !== null ? await this.courseTitle(account.teacher, account.courseId) : null;

    return {
      ...base,
      achievement: {
        pda: pda.toBase58(),
        student: account.student.toBase58(),
        teacher: account.teacher.toBase58(),
        title: account.title,
        kind: account.kind,
        courseId: account.courseId,
        courseTitle,
        explorerUrl: explorerAddressUrl(pda.toBase58(), this.config.cluster),
      },
    };
  }

  private toCourseRecord(pda: PublicKey, account: RawCourse): CourseRecord {
    const courseId = toBigInt(account.courseId);
    if (courseId === null) {
      throw new Error(`Course ${pda.toBase58()} is missing course_id`);
    }
    return {
      courseId: courseId.toString(),
      title: account.title?.trim() ?? "",
      active: Boolean(account.active),
      pda: pda.toBase58(),
      explorerUrl: explorerAddressUrl(pda.toBase58(), this.config.cluster),
    };
  }

  private toAchievementRecord(
    pda: PublicKey,
    account: RawAchievement,
    courseTitles: Map<string, string>,
  ): AchievementRecord {
    const courseId = toBigInt(account.courseId);
    const courseIdStr = courseId?.toString() ?? null;
    return {
      pda: pda.toBase58(),
      student: new PublicKey(account.student).toBase58(),
      teacher: new PublicKey(account.teacher).toBase58(),
      title: account.title?.trim() ?? "",
      kind: mapAchievementKind(account.achievementType),
      courseId: courseIdStr,
      courseTitle: courseIdStr ? (courseTitles.get(courseIdStr) ?? null) : null,
      explorerUrl: explorerAddressUrl(pda.toBase58(), this.config.cluster),
    };
  }
}

function parseStudents(value: unknown): PublicKey[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => new PublicKey(entry as PublicKey | string | Uint8Array));
}

function compareDecimal(left: string, right: string): number {
  const a = BigInt(left);
  const b = BigInt(right);
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
