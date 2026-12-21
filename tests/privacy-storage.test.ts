import { describe, expect, it, vi } from "vitest";
import {
  clearNutriXcelStorage,
  DISH_CACHE_KEY,
  LEGACY_KEYS,
  newProfile,
  PROFILE_KEY,
  readProfileStorage,
  removeLegacyProfiles,
  saveProfile,
} from "@/lib/privacy/profile-storage";

class TestStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  key(index: number) { return Array.from(this.data.keys())[index] ?? null; }
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
  clear() { this.data.clear(); }
}

const [v3Key, v2Key] = LEGACY_KEYS;
const legacy = {
  fullName: "Hồ sơ thử",
  conditions: ["gout"],
  medications: ["allopurinol"],
  allergies: ["Lạc"],
  customAi: { provider: "demo", apiKey: "TEST_ONLY" },
  recentDishes: ["Canh rau"],
};
const loggedMeal = {
  id: "meal-1",
  dateKey: "2026-01-02",
  mealSlot: "lunch" as const,
  memberId: "self",
  dishName: "Món thử",
  servings: 1,
  nutrients: {
    caloriesKcal: 100, sodiumMg: 12, addedSugarG: 0, potassiumMg: 0,
    purineMg: 0, saturatedFatG: 0,
  },
  avoidedBlockedNames: ["Thành phần thử"],
  createdAt: "2026-01-02T00:00:00.000Z",
};

describe("on-device profile storage", () => {
  it("starts in memory with no assumed diagnoses or body measurements", () => {
    const storage = new TestStorage();
    expect(readProfileStorage(storage)).toEqual({ mode: "empty" });
    expect(newProfile()).toMatchObject({
      conditions: [], medications: [], allergies: [],
      biometrics: { age: 0, heightCm: 0, weightKg: 0 },
      members: [{ conditions: [], medications: [], allergies: [] }],
      recentDishes: [], mealLogs: [],
    });
    const sample = newProfile(true);
    sample.members[0].medications.push("statin");
    expect(sample.conditions.length).toBeGreaterThan(0);
    expect(newProfile().members[0].medications).toEqual([]);
    expect(storage.length).toBe(0);
  });

  it("offers v2 for review with credentials removed and no active v4 copy", () => {
    const storage = new TestStorage();
    storage.setItem(v2Key, JSON.stringify(legacy));
    const result = readProfileStorage(storage);
    expect(result).toMatchObject({
      mode: "legacy",
      profile: {
        fullName: legacy.fullName, medications: legacy.medications,
        conditions: legacy.conditions, allergies: legacy.allergies,
        recentDishes: legacy.recentDishes, members: [{ id: "self", name: legacy.fullName }],
      },
    });
    expect(storage.getItem(PROFILE_KEY)).toBeNull();
    expect(storage.getItem(v2Key)).not.toMatch(/customAi|apiKey|TEST_ONLY/);
    expect(readProfileStorage(storage)).toEqual(result);
    removeLegacyProfiles(storage);
    expect(readProfileStorage(storage)).toEqual({ mode: "empty" });
  });

  it("retains family members, selections and the diary when migrating v3, scrubbing both copies", () => {
    const storage = new TestStorage();
    storage.setItem(v2Key, JSON.stringify(legacy));
    storage.setItem(v3Key, JSON.stringify({
      ...newProfile(),
      ...legacy,
      members: [
        { ...newProfile().members[0], conditions: ["diabetes"] },
        { id: "two", name: "Người thử", medications: ["statin"], allergies: ["Sữa"], api_key: "TEST_ONLY" },
      ],
      activeMemberIds: ["missing", "two", "two"],
      editingMemberId: "missing",
      mealLogs: [loggedMeal],
    }));
    const stored = readProfileStorage(storage);
    if (stored.mode !== "legacy") throw new Error("Expected an inactive legacy copy");
    expect(stored.profile).toMatchObject({
      activeMemberIds: ["two"], editingMemberId: "two",
      conditions: [], medications: ["statin"], allergies: ["Sữa"],
      mealLogs: [loggedMeal],
    });
    for (const key of LEGACY_KEYS) {
      expect(storage.getItem(key)).not.toMatch(/customAi|api_key|TEST_ONLY/);
      expect(storage.getItem(key)).toContain(legacy.fullName);
    }
    expect(storage.getItem(PROFILE_KEY)).toBeNull();
    saveProfile(storage, stored.profile);
    removeLegacyProfiles(storage);
    expect(storage.length).toBe(1);
    expect(readProfileStorage(storage)).toEqual({ mode: "saved", profile: stored.profile });
  });

  it("leaves the sanitized original available if a quota error blocks saving", () => {
    const storage = new TestStorage();
    storage.setItem(v2Key, JSON.stringify(legacy));
    const stored = readProfileStorage(storage);
    if (stored.mode !== "legacy") throw new Error("Expected legacy data");
    vi.spyOn(storage, "setItem").mockImplementationOnce(() => { throw new Error("quota"); });
    expect(() => saveProfile(storage, stored.profile)).toThrow("quota");
    expect(readProfileStorage(storage)).toEqual(stored);
    expect(storage.getItem(PROFILE_KEY)).toBeNull();
  });

  it("allows only profile fields and derives restrictions from valid active members", () => {
    const storage = new TestStorage();
    const profile = {
      ...newProfile(),
      customAi: legacy.customAi,
      medications: ["ccb" as const],
      members: [{ ...newProfile().members[0], conditions: ["gout" as const], secret: "TEST_ONLY" }],
      biometrics: { ...newProfile().biometrics, apiKey: "TEST_ONLY" },
      mealLogs: [{ ...loggedMeal, privateAnnotation: "TEST_ONLY" }],
      activeMemberIds: ["missing"],
    };
    saveProfile(storage, profile);
    const raw = storage.getItem(PROFILE_KEY)!;
    expect(JSON.parse(raw).rememberOnDevice).toBe(true);
    expect(raw).not.toMatch(/customAi|TEST_ONLY|apiKey|ccb|privateAnnotation/);
    expect(readProfileStorage(storage)).toMatchObject({
      mode: "saved", profile: {
        conditions: ["gout"], medications: [], activeMemberIds: ["self"],
        mealLogs: [loggedMeal],
      },
    });
    expect(() => saveProfile(storage, { ...newProfile(), members: [] })).toThrow();
    expect(storage.getItem(PROFILE_KEY)).toBe(raw);
  });

  it.each([
    "invalid JSON",
    JSON.stringify(newProfile()),
    JSON.stringify({ rememberOnDevice: false, profile: newProfile() }),
    JSON.stringify({ rememberOnDevice: true, profile: { members: [] } }),
    JSON.stringify({ rememberOnDevice: true, profile: { members: [{ id: "x", name: "x", conditions: ["fake"] }] } }),
    JSON.stringify({ rememberOnDevice: true, profile: { ...newProfile(), biometrics: { weightKg: -1 } } }),
    JSON.stringify({ rememberOnDevice: true, profile: { ...newProfile(), mealLogs: [{}] } }),
  ])("rejects malformed or unconsented storage without auto-saving", (raw) => {
    const storage = new TestStorage();
    storage.setItem(PROFILE_KEY, raw);
    expect(readProfileStorage(storage)).toEqual({ mode: "invalid" });
    expect(storage.getItem(PROFILE_KEY)).toBe(raw);
  });

  it("cleans up stale credentials even with an opted-in profile", () => {
    const storage = new TestStorage();
    storage.setItem(v2Key, JSON.stringify(legacy));
    storage.setItem(v3Key, '{"customAi":{"apiKey":"TEST_ONLY"');
    storage.setItem(PROFILE_KEY, JSON.stringify({
      rememberOnDevice: true, profile: { ...newProfile(), customAi: legacy.customAi },
    }));
    expect(readProfileStorage(storage)).toMatchObject({
      mode: "saved", profile: newProfile(), legacy: { fullName: legacy.fullName },
    });
    expect(storage.getItem(v3Key)).toBeNull();
    expect(storage.getItem(v2Key)).not.toContain("TEST_ONLY");
    expect(storage.getItem(PROFILE_KEY)).not.toContain("TEST_ONLY");
  });

  it("never loads diary entries for a deleted member", () => {
    const storage = new TestStorage();
    saveProfile(storage, { ...newProfile(), mealLogs: [loggedMeal, { ...loggedMeal, id: "other", memberId: "removed" }] });
    const saved = readProfileStorage(storage);
    if (saved.mode !== "saved") throw new Error("Expected saved profile");
    expect(saved.profile.mealLogs).toEqual([loggedMeal]);
  });

  it("erases known keys in both storage areas, leaving unrelated application data intact", () => {
    const localStorage = new TestStorage();
    const sessionStorage = new TestStorage();
    for (const area of [localStorage, sessionStorage]) {
      for (const key of [PROFILE_KEY, ...LEGACY_KEYS, DISH_CACHE_KEY, "other-app"]) {
        area.setItem(key, "example");
      }
    }
    expect(clearNutriXcelStorage({ localStorage, sessionStorage })).toBe(true);
    for (const area of [localStorage, sessionStorage]) {
      expect(area.length).toBe(1);
      expect(area.getItem("other-app")).toBe("example");
    }
  });

  it("reports partial deletion and continues when one storage area is blocked", () => {
    const sessionStorage = new TestStorage();
    sessionStorage.setItem(DISH_CACHE_KEY, "cached");
    expect(clearNutriXcelStorage({
      get localStorage(): Storage { throw new Error("blocked"); },
      sessionStorage,
    })).toBe(false);
    expect(sessionStorage.length).toBe(0);
  });
});
