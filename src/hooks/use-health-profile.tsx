"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/locale";
import { SCANNER_TEXT } from "@/lib/i18n/scanner-text";
import type {
  ConditionId,
  FamilyMemberProfile,
  MedicationId,
} from "@/lib/medical/types";
import { isMeaningfulAllergy } from "@/lib/medical/criteria";
import type { MealLogEntry } from "@/lib/nutrition/diary-storage";

import {
  clearNutriXcelStorage,
  computeCombinedProfile,
  DISH_CACHE_KEY,
  LEGACY_KEYS,
  newProfile,
  PROFILE_KEY,
  readProfileStorage,
  removeLegacyProfiles,
  saveProfile,
  type HealthProfileState,
  type UserBiometrics,
} from "@/lib/privacy/profile-storage";

export type { HealthProfileState, UserBiometrics } from "@/lib/privacy/profile-storage";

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

interface ProfileSession {
  personal: HealthProfileState;
  sample: HealthProfileState | null;
  legacy: HealthProfileState | null;
  rememberOnDevice: boolean;
  storageError: string | null;
  hydrated: boolean;
}

function emptySession(hydrated = false): ProfileSession {
  return {
    personal: newProfile(),
    sample: null,
    legacy: null,
    rememberOnDevice: false,
    storageError: null,
    hydrated,
  };
}

const readError = "Không thể truy cập bộ nhớ trình duyệt. Hồ sơ hiện chỉ dùng trong thẻ này.";
const writeError = "Không thể lưu thay đổi. Hãy kiểm tra dữ liệu, dung lượng và quyền lưu của trình duyệt.";
const clearError = "Đã xóa dữ liệu trong bộ nhớ tạm nhưng có thể còn bản lưu trên thiết bị. Hãy kiểm tra quyền lưu và thử xóa lại.";

function loadSession(): ProfileSession {
  const session = emptySession(true);
  try {
    const saved = readProfileStorage(window.localStorage);
    if (saved.mode === "saved") {
      session.personal = saved.profile;
      session.legacy = saved.legacy ?? null;
      session.rememberOnDevice = true;
    } else if (saved.mode === "legacy") {
      session.legacy = saved.profile;
    } else if (saved.mode === "invalid") {
      session.storageError = "Không thể đọc hồ sơ đã lưu. NutriXcel đang dùng hồ sơ trống trong thẻ này.";
    }
  } catch {
    session.storageError = readError;
  }
  return session;
}

interface HealthProfileContextValue {
  profile: HealthProfileState;
  activeMembers: FamilyMemberProfile[];
  editingMember: FamilyMemberProfile;
  hydrated: boolean;
  isSample: boolean;
  useSampleProfile: () => void;
  leaveSampleProfile: () => void;
  rememberOnDevice: boolean;
  setRememberOnDevice: (remember: boolean) => void;
  hasLegacyProfile: boolean;
  discardLegacyProfile: () => void;
  storageError: string | null;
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
  const pathname = usePathname();
  const { locale, t } = useLocale();
  const [session, setSession] = React.useState(() => emptySession());
  const { personal, sample, legacy, rememberOnDevice, storageError, hydrated } = session;
  const profile = sample ?? personal;
  const savedProfile = React.useRef<HealthProfileState | null>(null);
  const resetChannel = React.useRef<BroadcastChannel | null>(null);
  const [resetVersion, remountChildren] = React.useReducer((n) => n + 1, 0);

  const resetMemory = React.useCallback((cleared: boolean) => {
    savedProfile.current = null;
    setSession({ ...emptySession(true), storageError: cleared ? null : clearError });
    // Remove old results and form values held in descendants, including in other tabs.
    remountChildren();
  }, []);

  React.useEffect(() => {
    const syncStorage = (event?: StorageEvent) => {
      if (event?.key && event.key !== PROFILE_KEY && !LEGACY_KEYS.some((key) => key === event.key)) return;
      const next = loadSession();
      // Follow storage changes only in tabs that loaded or explicitly saved this profile.
      // A full erasure also reaches independent temporary tabs via the reset channel.
      const followsSavedProfile = !event || savedProfile.current !== null;
      if (followsSavedProfile) savedProfile.current = next.rememberOnDevice ? next.personal : null;
      if (event && (!event.key || (followsSavedProfile && event.key === PROFILE_KEY && !event.newValue)) && !next.rememberOnDevice) {
        resetMemory(!next.storageError);
        return;
      }
      setSession((prev) => {
        if (!event) return next;
        // Another tab opting in must not replace this tab’s temporary edits or start saving them.
        if (!prev.rememberOnDevice) {
          return { ...prev, legacy: next.legacy, storageError: next.storageError };
        }
        return { ...next, sample: prev.sample };
      });
    };
    syncStorage();
    window.addEventListener("storage", syncStorage);
    try {
      window.sessionStorage.removeItem(DISH_CACHE_KEY);
    } catch {
      setSession((prev) => ({ ...prev, storageError: prev.storageError ?? "Không thể xóa bộ nhớ đệm của phiên cũ." }));
    }

    // A reset also needs to reach memory-only tabs, where no key exists to remove.
    if (typeof BroadcastChannel !== "undefined") {
      try {
        const channel = new BroadcastChannel("nutrixcel-reset");
        resetChannel.current = channel;
        channel.onmessage = ({ data }) => {
          if (data !== "reset") return;
          try {
            for (const key of [PROFILE_KEY, ...LEGACY_KEYS, DISH_CACHE_KEY]) window.sessionStorage.removeItem(key);
            resetMemory(true);
          } catch {
            resetMemory(false);
          }
        };
      } catch {
        // The storage listener remains available when channels are blocked.
      }
    }
    return () => {
      window.removeEventListener("storage", syncStorage);
      resetChannel.current?.close();
      resetChannel.current = null;
    };
  }, [resetMemory]);

  React.useEffect(() => {
    if (!rememberOnDevice || personal === savedProfile.current) return;
    try {
      // A pending edit must not recreate a profile just erased in another tab.
      if (!window.localStorage.getItem(PROFILE_KEY)) {
        resetMemory(true);
        return;
      }
      saveProfile(window.localStorage, personal);
      savedProfile.current = personal;
      setSession((prev) => prev.storageError ? { ...prev, storageError: null } : prev);
    } catch {
      setSession((prev) => ({ ...prev, storageError: writeError }));
    }
  }, [personal, rememberOnDevice, resetMemory]);

  const setProfile = React.useCallback((update: (value: HealthProfileState) => HealthProfileState) => {
    setSession((prev) => prev.sample
      ? { ...prev, sample: update(prev.sample) }
      : { ...prev, personal: update(prev.personal) });
  }, []);

  const useSampleProfile = React.useCallback(() => {
    setSession((prev) => prev.sample ? prev : { ...prev, sample: newProfile(true) });
  }, []);

  const leaveSampleProfile = React.useCallback(() => {
    setSession((prev) => ({ ...prev, sample: null }));
    remountChildren();
  }, []);

  const discardLegacyProfile = React.useCallback(() => {
    try {
      removeLegacyProfiles(window.localStorage);
      setSession((prev) => ({ ...prev, legacy: null, storageError: null }));
    } catch {
      setSession((prev) => ({ ...prev, storageError: "Không thể xóa hồ sơ cũ. Hãy kiểm tra quyền lưu và thử lại." }));
    }
  }, []);

  const setRememberOnDevice = React.useCallback((remember: boolean) => {
    if (!hydrated || sample || remember === rememberOnDevice) return;
    const next = remember && legacy ? legacy : personal;
    try {
      if (remember) {
        if (window.localStorage.getItem(PROFILE_KEY) && readProfileStorage(window.localStorage).mode === "saved" &&
            !window.confirm(t(
              "Thiết bị đã có hồ sơ được lưu từ thẻ khác. Thay thế bằng hồ sơ trong thẻ này?",
              "This device already has a profile saved from another tab. Replace it with the profile in this tab?"
            ))) return;
        saveProfile(window.localStorage, next);
      } else {
        removeLegacyProfiles(window.localStorage);
        window.localStorage.removeItem(PROFILE_KEY);
      }
      savedProfile.current = remember ? next : null;
      setSession((prev) => ({
        ...prev,
        personal: next,
        legacy: remember ? prev.legacy : null,
        rememberOnDevice: remember,
        storageError: null,
      }));
      // Keep the original available for retry if writing v4 failed.
      if (legacy && remember) discardLegacyProfile();
    } catch {
      setSession((prev) => ({
        ...prev,
        storageError: remember ? writeError : "Không thể tắt lưu. Hãy kiểm tra quyền lưu và thử lại.",
      }));
    }
  }, [discardLegacyProfile, hydrated, legacy, personal, rememberOnDevice, sample, t]);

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
    [setProfile]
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
      if (!clean || !isMeaningfulAllergy(clean)) return;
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
  }, [setProfile]);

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
  }, [setProfile]);

  const setEditingMemberId = React.useCallback((memberId: string) => {
    setProfile((prev) => {
      if (!prev.members.some((m) => m.id === memberId)) return prev;
      return { ...prev, editingMemberId: memberId };
    });
  }, [setProfile]);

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
    [setProfile]
  );

  const removeFamilyMember = React.useCallback((memberId: string) => {
    setProfile((prev) => {
      if (prev.members.length <= 1 || memberId === "self") return prev;
      const nextMembers = prev.members.filter((m) => m.id !== memberId);
      const nextActive = prev.activeMemberIds.filter((id) => id !== memberId);
      const safeActive =
        nextActive.length > 0 ? nextActive : [nextMembers[0].id];
      const combined = computeCombinedProfile(nextMembers, safeActive);
      return {
        ...prev,
        members: nextMembers,
        mealLogs: prev.mealLogs.filter((entry) => entry.memberId !== memberId),
        activeMemberIds: safeActive,
        editingMemberId:
          prev.editingMemberId === memberId
            ? safeActive[0]
            : prev.editingMemberId,
        ...combined,
      };
    });
  }, [setProfile]);

  const updateBiometrics = React.useCallback(
    (patch: Partial<UserBiometrics>) => {
      setProfile((prev) => ({
        ...prev,
        biometrics: { ...prev.biometrics, ...patch },
      }));
    },
    [setProfile]
  );

  const setFullName = React.useCallback((fullName: string) => {
    setProfile((prev) => ({ ...prev, fullName }));
  }, [setProfile]);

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
  }, [setProfile]);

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
    [setProfile]
  );

  const deleteMealLog = React.useCallback((logId: string) => {
    setProfile((prev) => ({
      ...prev,
      mealLogs: prev.mealLogs.filter((l) => l.id !== logId),
    }));
  }, [setProfile]);

  const resetProfile = React.useCallback(() => {
    resetMemory(clearNutriXcelStorage(window));
    resetChannel.current?.postMessage("reset");
  }, [resetMemory]);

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
      isSample: sample !== null,
      useSampleProfile,
      leaveSampleProfile,
      rememberOnDevice,
      setRememberOnDevice,
      hasLegacyProfile: legacy !== null,
      discardLegacyProfile,
      storageError,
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
      sample,
      useSampleProfile,
      leaveSampleProfile,
      rememberOnDevice,
      setRememberOnDevice,
      legacy,
      discardLegacyProfile,
      storageError,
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
      recordRecentDish,
      logMeal,
      deleteMealLog,
      resetProfile,
    ]
  );

  return (
    <HealthProfileContext.Provider value={value}>
      {pathname.replace(/\/$/, "") !== "/privacy" && (legacy || storageError) && (
        <aside role="status" className="border-b border-[var(--border)] bg-[var(--caution-bg)] print:hidden">
          <div className="nx-wrap flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm leading-relaxed text-[var(--caution)]">
            <span>
              {storageError
                ? (locale === "en" ? (SCANNER_TEXT[storageError] ?? storageError) : storageError)
                : t(
                    "Có hồ sơ cũ trên thiết bị này. Hãy chọn giữ hoặc xóa trước khi tiếp tục.",
                    "A legacy profile was found on this device. Choose to keep or delete it before continuing."
                  )}
            </span>
            <Link className="nx-link" href="/privacy">
              {t("Quản lý quyền riêng tư", "Manage privacy")}
            </Link>
          </div>
        </aside>
      )}
      <React.Fragment key={resetVersion}>{children}</React.Fragment>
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
