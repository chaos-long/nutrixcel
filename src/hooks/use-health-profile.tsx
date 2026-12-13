"use client";

import * as React from "react";
import type { ActivityLevel, Gender } from "@/lib/health/bmi-tdee";
import type {
  ConditionId,
  FamilyMemberProfile,
  MedicationId,
} from "@/lib/medical/types";
import type { AiProviderId } from "@/lib/ai/providers";
import type { MealLogEntry } from "@/lib/nutrition/diary-storage";

export interface UserBiometrics {
  age: number;
  weightKg: number;
  heightCm: number;
  gender: Gender;
  activityLevel: ActivityLevel;
}

export interface CustomAiConfig {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  forceDemo: boolean;
}

export interface HealthProfileState {
  fullName: string;
  members: FamilyMemberProfile[];
  activeMemberIds: string[];
  editingMemberId: string;
  /** Combined effective arrays across all activeMemberIds (kept in sync automatically) */
  conditions: ConditionId[];
  medications: MedicationId[];
  allergies: string[];
  biometrics: UserBiometrics;
  customAi: CustomAiConfig;
  recentDishes: string[];
  mealLogs: MealLogEntry[];
}

export const FAMILY_MEMBER_PRESETS: Array<Omit<FamilyMemberProfile, "id">> = [
  {
    name: "Bố",
    conditions: ["diabetes", "hypertension"],
    medications: ["statin", "metformin"],
    allergies: [],
  },
  {
    name: "Mẹ",
    conditions: ["gout", "dyslipidemia"],
    medications: [],
    allergies: [],
  },
  {
    name: "Ông / Bà (Thận)",
    conditions: ["ckd", "hypertension"],
    medications: ["acei_arb"],
    allergies: [],
  },
];

const STORAGE_KEY = "nutrixcel_v3_profile";
const LEGACY_V2_KEY = "nutrixcel_v2_profile";

const DEFAULT_SELF_MEMBER: FamilyMemberProfile = {
  id: "self",
  name: "Bản thân",
  conditions: ["diabetes", "hypertension"],
  medications: [],
  allergies: [],
};

function computeCombinedProfile(
  members: FamilyMemberProfile[],
  activeMemberIds: string[]
) {
  const active = members.filter((m) => activeMemberIds.includes(m.id));
  const target = active.length > 0 ? active : members.slice(0, 1);
  return {
    conditions: Array.from(new Set(target.flatMap((m) => m.conditions))),
    medications: Array.from(new Set(target.flatMap((m) => m.medications))),
    allergies: Array.from(new Set(target.flatMap((m) => m.allergies))),
  };
}

const DEFAULT_PROFILE: HealthProfileState = {
  fullName: "",
  members: [DEFAULT_SELF_MEMBER],
  activeMemberIds: ["self"],
  editingMemberId: "self",
  conditions: DEFAULT_SELF_MEMBER.conditions,
  medications: DEFAULT_SELF_MEMBER.medications,
  allergies: DEFAULT_SELF_MEMBER.allergies,
  biometrics: {
    age: 45,
    weightKg: 65,
    heightCm: 165,
    gender: "male",
    activityLevel: "light",
  },
  customAi: {
    provider: "gemini",
    apiKey: "",
    model: "",
    forceDemo: false,
  },
  recentDishes: [],
  mealLogs: [],
};

interface HealthProfileContextValue {
  profile: HealthProfileState;
  activeMembers: FamilyMemberProfile[];
  editingMember: FamilyMemberProfile;
  hydrated: boolean;
  toggleCondition: (conditionId: ConditionId) => void;
  toggleMedication: (medicationId: MedicationId) => void;
  addAllergy: (allergy: string) => void;
  removeAllergy: (allergy: string) => void;
  toggleActiveMember: (memberId: string) => void;
  selectSingleMember: (memberId: string) => void;
  setEditingMemberId: (memberId: string) => void;
  addFamilyMember: (member: Omit<FamilyMemberProfile, "id">) => string;
  removeFamilyMember: (memberId: string) => void;
  updateBiometrics: (patch: Partial<UserBiometrics>) => void;
  setFullName: (name: string) => void;
  updateCustomAi: (patch: Partial<CustomAiConfig>) => void;
  recordRecentDish: (dishName: string) => void;
  logMeal: (entry: Omit<MealLogEntry, "id" | "createdAt">) => void;
  deleteMealLog: (logId: string) => void;
  resetProfile: () => void;
}

const HealthProfileContext =
  React.createContext<HealthProfileContextValue | null>(null);

export function HealthProfileProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [profile, setProfile] =
    React.useState<HealthProfileState>(DEFAULT_PROFILE);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const savedV3 = window.localStorage.getItem(STORAGE_KEY);
      if (savedV3) {
        const parsed = JSON.parse(savedV3) as Partial<HealthProfileState>;
        const members =
          Array.isArray(parsed.members) && parsed.members.length > 0
            ? parsed.members
            : DEFAULT_PROFILE.members;
        const activeIds =
          Array.isArray(parsed.activeMemberIds) &&
          parsed.activeMemberIds.length > 0
            ? parsed.activeMemberIds.filter((id) =>
                members.some((m) => m.id === id)
              )
            : [members[0].id];
        const safeActiveIds = activeIds.length > 0 ? activeIds : [members[0].id];
        const editingId =
          parsed.editingMemberId &&
          members.some((m) => m.id === parsed.editingMemberId)
            ? parsed.editingMemberId
            : safeActiveIds[0];
        const combined = computeCombinedProfile(members, safeActiveIds);

        setProfile((prev) => ({
          ...prev,
          ...parsed,
          members,
          activeMemberIds: safeActiveIds,
          editingMemberId: editingId,
          ...combined,
          biometrics: { ...prev.biometrics, ...(parsed.biometrics ?? {}) },
          customAi: { ...prev.customAi, ...(parsed.customAi ?? {}) },
          recentDishes: Array.isArray(parsed.recentDishes)
            ? parsed.recentDishes
            : prev.recentDishes,
          mealLogs: Array.isArray(parsed.mealLogs) ? parsed.mealLogs : [],
        }));
      } else {
        // Seamless migration from v2.x localStorage
        const legacy = window.localStorage.getItem(LEGACY_V2_KEY);
        if (legacy) {
          const parsed = JSON.parse(legacy) as {
            fullName?: string;
            conditions?: ConditionId[];
            medications?: MedicationId[];
            allergies?: string[];
            biometrics?: Partial<UserBiometrics>;
            customAi?: Partial<CustomAiConfig>;
            recentDishes?: string[];
          };
          const migratedSelf: FamilyMemberProfile = {
            id: "self",
            name: parsed.fullName?.trim() || "Bản thân",
            conditions: Array.isArray(parsed.conditions)
              ? parsed.conditions
              : DEFAULT_SELF_MEMBER.conditions,
            medications: Array.isArray(parsed.medications)
              ? parsed.medications
              : [],
            allergies: Array.isArray(parsed.allergies) ? parsed.allergies : [],
          };
          const combined = computeCombinedProfile([migratedSelf], ["self"]);
          setProfile((prev) => ({
            ...prev,
            fullName: parsed.fullName || "",
            members: [migratedSelf],
            activeMemberIds: ["self"],
            editingMemberId: "self",
            ...combined,
            biometrics: { ...prev.biometrics, ...(parsed.biometrics ?? {}) },
            customAi: { ...prev.customAi, ...(parsed.customAi ?? {}) },
            recentDishes: Array.isArray(parsed.recentDishes)
              ? parsed.recentDishes
              : [],
          }));
        }
      }
    } catch {
      // Ignore corrupt storage gracefully
    } finally {
      setHydrated(true);
    }
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, hydrated]);

  const mutateEditingMember = React.useCallback(
    (updater: (m: FamilyMemberProfile) => FamilyMemberProfile) => {
      setProfile((prev) => {
        const targetId = prev.editingMemberId || prev.activeMemberIds[0] || prev.members[0].id;
        const nextMembers = prev.members.map((m) =>
          m.id === targetId ? updater(m) : m
        );
        const combined = computeCombinedProfile(
          nextMembers,
          prev.activeMemberIds
        );
        return {
          ...prev,
          members: nextMembers,
          ...combined,
        };
      });
    },
    []
  );

  const toggleCondition = React.useCallback(
    (conditionId: ConditionId) => {
      mutateEditingMember((m) => {
        const exists = m.conditions.includes(conditionId);
        return {
          ...m,
          conditions: exists
            ? m.conditions.filter((c) => c !== conditionId)
            : [...m.conditions, conditionId],
        };
      });
    },
    [mutateEditingMember]
  );

  const toggleMedication = React.useCallback(
    (medicationId: MedicationId) => {
      mutateEditingMember((m) => {
        const exists = m.medications.includes(medicationId);
        return {
          ...m,
          medications: exists
            ? m.medications.filter((med) => med !== medicationId)
            : [...m.medications, medicationId],
        };
      });
    },
    [mutateEditingMember]
  );

  const addAllergy = React.useCallback(
    (allergy: string) => {
      const clean = allergy.trim();
      if (!clean) return;
      mutateEditingMember((m) => {
        if (m.allergies.some((a) => a.toLowerCase() === clean.toLowerCase())) {
          return m;
        }
        return { ...m, allergies: [...m.allergies, clean] };
      });
    },
    [mutateEditingMember]
  );

  const removeAllergy = React.useCallback(
    (allergy: string) => {
      mutateEditingMember((m) => ({
        ...m,
        allergies: m.allergies.filter((a) => a !== allergy),
      }));
    },
    [mutateEditingMember]
  );

  const toggleActiveMember = React.useCallback((memberId: string) => {
    setProfile((prev) => {
      const exists = prev.activeMemberIds.includes(memberId);
      let nextActive: string[];
      if (exists) {
        if (prev.activeMemberIds.length <= 1) return prev; // always keep at least 1 active
        nextActive = prev.activeMemberIds.filter((id) => id !== memberId);
      } else {
        nextActive = [...prev.activeMemberIds, memberId];
      }
      const combined = computeCombinedProfile(prev.members, nextActive);
      return {
        ...prev,
        activeMemberIds: nextActive,
        editingMemberId: nextActive.includes(prev.editingMemberId)
          ? prev.editingMemberId
          : nextActive[0],
        ...combined,
      };
    });
  }, []);

  const selectSingleMember = React.useCallback((memberId: string) => {
    setProfile((prev) => {
      if (!prev.members.some((m) => m.id === memberId)) return prev;
      const combined = computeCombinedProfile(prev.members, [memberId]);
      return {
        ...prev,
        activeMemberIds: [memberId],
        editingMemberId: memberId,
        ...combined,
      };
    });
  }, []);

  const setEditingMemberId = React.useCallback((memberId: string) => {
    setProfile((prev) => {
      if (!prev.members.some((m) => m.id === memberId)) return prev;
      return { ...prev, editingMemberId: memberId };
    });
  }, []);

  const addFamilyMember = React.useCallback(
    (member: Omit<FamilyMemberProfile, "id">) => {
      const id = `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      setProfile((prev) => {
        const nextMembers = [...prev.members, { ...member, id }];
        const nextActive = [...prev.activeMemberIds, id];
        const combined = computeCombinedProfile(nextMembers, nextActive);
        return {
          ...prev,
          members: nextMembers,
          activeMemberIds: nextActive,
          editingMemberId: id,
          ...combined,
        };
      });
      return id;
    },
    []
  );

  const removeFamilyMember = React.useCallback((memberId: string) => {
    setProfile((prev) => {
      if (prev.members.length <= 1) return prev;
      const nextMembers = prev.members.filter((m) => m.id !== memberId);
      const nextActive = prev.activeMemberIds.filter((id) => id !== memberId);
      const safeActive =
        nextActive.length > 0 ? nextActive : [nextMembers[0].id];
      const combined = computeCombinedProfile(nextMembers, safeActive);
      return {
        ...prev,
        members: nextMembers,
        activeMemberIds: safeActive,
        editingMemberId:
          prev.editingMemberId === memberId
            ? safeActive[0]
            : prev.editingMemberId,
        ...combined,
      };
    });
  }, []);

  const updateBiometrics = React.useCallback(
    (patch: Partial<UserBiometrics>) => {
      setProfile((prev) => ({
        ...prev,
        biometrics: { ...prev.biometrics, ...patch },
      }));
    },
    []
  );

  const setFullName = React.useCallback((fullName: string) => {
    setProfile((prev) => ({ ...prev, fullName }));
  }, []);

  const updateCustomAi = React.useCallback((patch: Partial<CustomAiConfig>) => {
    setProfile((prev) => ({
      ...prev,
      customAi: { ...prev.customAi, ...patch },
    }));
  }, []);

  const recordRecentDish = React.useCallback((dishName: string) => {
    const clean = dishName.trim();
    if (!clean) return;
    setProfile((prev) => {
      const filtered = prev.recentDishes.filter(
        (d) => d.toLowerCase() !== clean.toLowerCase()
      );
      return {
        ...prev,
        recentDishes: [clean, ...filtered].slice(0, 6),
      };
    });
  }, []);

  const logMeal = React.useCallback(
    (entry: Omit<MealLogEntry, "id" | "createdAt">) => {
      const fullEntry: MealLogEntry = {
        ...entry,
        id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setProfile((prev) => ({
        ...prev,
        mealLogs: [fullEntry, ...prev.mealLogs].slice(0, 200),
      }));
    },
    []
  );

  const deleteMealLog = React.useCallback((logId: string) => {
    setProfile((prev) => ({
      ...prev,
      mealLogs: prev.mealLogs.filter((l) => l.id !== logId),
    }));
  }, []);

  const resetProfile = React.useCallback(() => {
    setProfile(DEFAULT_PROFILE);
  }, []);

  const activeMembers = React.useMemo(
    () =>
      profile.members.filter((m) => profile.activeMemberIds.includes(m.id)),
    [profile.members, profile.activeMemberIds]
  );

  const editingMember = React.useMemo(
    () =>
      profile.members.find((m) => m.id === profile.editingMemberId) ??
      profile.members[0],
    [profile.members, profile.editingMemberId]
  );

  const value = React.useMemo<HealthProfileContextValue>(
    () => ({
      profile,
      activeMembers,
      editingMember,
      hydrated,
      toggleCondition,
      toggleMedication,
      addAllergy,
      removeAllergy,
      toggleActiveMember,
      selectSingleMember,
      setEditingMemberId,
      addFamilyMember,
      removeFamilyMember,
      updateBiometrics,
      setFullName,
      updateCustomAi,
      recordRecentDish,
      logMeal,
      deleteMealLog,
      resetProfile,
    }),
    [
      profile,
      activeMembers,
      editingMember,
      hydrated,
      toggleCondition,
      toggleMedication,
      addAllergy,
      removeAllergy,
      toggleActiveMember,
      selectSingleMember,
      setEditingMemberId,
      addFamilyMember,
      removeFamilyMember,
      updateBiometrics,
      setFullName,
      updateCustomAi,
      recordRecentDish,
      logMeal,
      deleteMealLog,
      resetProfile,
    ]
  );

  return (
    <HealthProfileContext.Provider value={value}>
      {children}
    </HealthProfileContext.Provider>
  );
}

export function useHealthProfile() {
  const ctx = React.useContext(HealthProfileContext);
  if (!ctx) {
    throw new Error(
      "useHealthProfile must be used inside HealthProfileProvider"
    );
  }
  return ctx;
}
