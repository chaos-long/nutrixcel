import { z } from "zod";
import { CONDITION_IDS, MEDICATION_IDS } from "@/lib/ai/schemas";
import type { BiometricsInput } from "@/lib/health/bmi-tdee";
import type { FamilyMemberProfile } from "@/lib/medical/types";
import type { MealLogEntry } from "@/lib/nutrition/diary-storage";

export const PROFILE_KEY = "nutrixcel_v4_profile";
export const LEGACY_KEYS = ["nutrixcel_v3_profile", "nutrixcel_v2_profile"] as const;
export const DISH_CACHE_KEY = "nutrixcel_dish_cache_v1";

export type UserBiometrics = BiometricsInput;
export interface HealthProfileState extends ReturnType<typeof computeCombinedProfile> {
  fullName: string;
  members: FamilyMemberProfile[];
  activeMemberIds: string[];
  editingMemberId: string;
  biometrics: UserBiometrics;
  recentDishes: string[];
  mealLogs: MealLogEntry[];
}

export function computeCombinedProfile(
  members: FamilyMemberProfile[],
  activeMemberIds: string[]
) {
  const active = members.filter((member) => activeMemberIds.includes(member.id));
  const selected = active.length > 0 ? active : members.slice(0, 1);
  return {
    conditions: [...new Set(selected.flatMap((m) => m.conditions))],
    medications: [...new Set(selected.flatMap((m) => m.medications))],
    allergies: [...new Set(selected.flatMap((m) => m.allergies))],
  };
}

export function newProfile(sample = false): HealthProfileState {
  const member: FamilyMemberProfile = {
    id: "self",
    name: sample ? "Hồ sơ mẫu" : "Bản thân",
    conditions: sample ? ["diabetes", "hypertension"] : [],
    medications: [],
    allergies: [],
  };
  return {
    fullName: "",
    members: [member],
    activeMemberIds: [member.id],
    editingMemberId: member.id,
    ...computeCombinedProfile([member], [member.id]),
    biometrics: {
      age: sample ? 45 : 0,
      weightKg: sample ? 65 : 0,
      heightCm: sample ? 165 : 0,
      gender: "male",
      activityLevel: "light",
    },
    recentDishes: [],
    mealLogs: [],
  };
}

// Only these fields may cross the persistence boundary. Combined restrictions are
// recalculated from members so stale or forged derived values cannot override them.
const id = z.string().min(1).max(120);
const name = z.string().trim().min(1).max(256);
const foodName = z.string().trim().min(1).max(1000);
const number = z.number().finite().nonnegative();
const restrictions = z.object({
  conditions: z.array(z.enum(CONDITION_IDS)).default([]),
  medications: z.array(z.enum(MEDICATION_IDS)).default([]),
  allergies: z.array(name).default([]),
});
const member = restrictions.extend({ id, name });
const biometrics = z.object({
  age: number.max(150),
  weightKg: number.max(1000),
  heightCm: number.max(300),
  gender: z.enum(["male", "female"]),
  activityLevel: z.enum(["sedentary", "light", "moderate", "heavy"]),
});
const meal = z.object({
  id,
  dateKey: z.string().date(),
  mealSlot: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  memberId: id,
  dishName: foodName,
  servings: number.positive(),
  nutrients: z.object({
    caloriesKcal: number,
    sodiumMg: number,
    addedSugarG: number,
    potassiumMg: number,
    purineMg: number,
    saturatedFatG: number,
  }),
  avoidedBlockedNames: z.array(foodName),
  createdAt: z.string().datetime(),
});
const profileFields = z.object({
  fullName: z.string().max(256).default(""),
  members: z.array(member).nonempty().refine(
    (members) => new Set(members.map((m) => m.id)).size === members.length
  ),
  activeMemberIds: z.array(id).default([]),
  editingMemberId: id.optional(),
  biometrics: biometrics.partial().default({}),
  recentDishes: z.array(foodName).max(6).default([]),
  mealLogs: z.array(meal).max(200).default([]),
});

const v2 = restrictions.extend({
  fullName: profileFields.shape.fullName,
  biometrics: profileFields.shape.biometrics,
  recentDishes: profileFields.shape.recentDishes,
});

function decodeProfile(value: unknown, isV2 = false): HealthProfileState | null {
  if (isV2) {
    const old = v2.safeParse(value);
    if (!old.success) return null;
    const { fullName, conditions, medications, allergies } = old.data;
    value = {
      ...old.data,
      members: [{ id: "self", name: fullName.trim() || "Bản thân", conditions, medications, allergies }],
    };
  }
  const result = profileFields.safeParse(value);
  if (!result.success) return null;
  const data = result.data;
  const ids = new Set(data.members.map((m) => m.id));
  const active = [...new Set(data.activeMemberIds.filter((id) => ids.has(id)))];
  if (!active.length) active.push(data.members[0].id);
  return {
    ...data,
    mealLogs: data.mealLogs.filter((entry) => ids.has(entry.memberId)),
    biometrics: { ...newProfile().biometrics, ...data.biometrics },
    activeMemberIds: active,
    editingMemberId: data.editingMemberId && ids.has(data.editingMemberId)
      ? data.editingMemberId
      : active[0],
    ...computeCombinedProfile(data.members, active),
  };
}

type ProfileStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type StoredProfile =
  | { mode: "saved"; profile: HealthProfileState; legacy?: HealthProfileState }
  | { mode: "legacy"; profile: HealthProfileState }
  | { mode: "empty" | "invalid" };

const savedEnvelope = z.object({
  rememberOnDevice: z.literal(true),
  profile: z.unknown(),
});

function scrubCredentials(storage: ProfileStorage, key: string, raw: string): unknown {
  let removed = false;
  let value: unknown;
  try {
    value = JSON.parse(raw, (field, entry) => {
      if (!/^(customAi|api[_-]?key)$/i.test(field)) return entry;
      removed = true;
      return undefined;
    });
  } catch {
    // Retain malformed data for user-directed deletion unless it could contain
    // credentials that cannot be detached from the broken JSON.
    if (/customAi|api[_-]?key/i.test(raw)) storage.removeItem(key);
    return undefined;
  }
  if (removed) storage.setItem(key, JSON.stringify(value));
  return value;
}

export function readProfileStorage(storage: ProfileStorage): StoredProfile {
  let pending: HealthProfileState | null = null;
  let invalid = false;
  // v3 sometimes left a v2 copy. Sanitize both, even if v4 already exists.
  for (const key of LEGACY_KEYS) {
    const raw = storage.getItem(key);
    if (raw === null) continue;
    const value = scrubCredentials(storage, key, raw);
    pending ??= decodeProfile(value, key === LEGACY_KEYS[1]);
    if (!pending) invalid = true;
  }
  const raw = storage.getItem(PROFILE_KEY);
  if (raw !== null) {
    const saved = savedEnvelope.safeParse(scrubCredentials(storage, PROFILE_KEY, raw));
    const profile = saved.success && decodeProfile(saved.data.profile);
    if (profile) return { mode: "saved", profile, ...(pending ? { legacy: pending } : {}) };
    invalid = true;
  }
  if (pending) return { mode: "legacy", profile: pending };
  return { mode: invalid ? "invalid" : "empty" };
}

export function saveProfile(storage: ProfileStorage, profile: HealthProfileState) {
  const data = profileFields.parse(profile);
  storage.setItem(PROFILE_KEY, JSON.stringify({ rememberOnDevice: true, profile: data }));
}

export function removeLegacyProfiles(storage: ProfileStorage) {
  for (const key of LEGACY_KEYS) storage.removeItem(key);
}

/** Include both storage areas, without clearing unrelated apps on the origin. */
export function clearNutriXcelStorage(browser: Pick<Window, "localStorage" | "sessionStorage">) {
  let cleared = true;
  for (const area of ["localStorage", "sessionStorage"] as const) {
    for (const key of [PROFILE_KEY, ...LEGACY_KEYS, DISH_CACHE_KEY]) {
      try {
        browser[area].removeItem(key);
      } catch {
        cleared = false;
      }
    }
  }
  return cleared;
}
