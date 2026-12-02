"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-store";
import { defaultProfile, defaultTargets, type Profile } from "@/lib/profile";
import { createClient } from "@/utils/supabase/client";

type ProfileStore = {
  profile: Profile;
  loading: boolean;
  /** Saves the profile. Returns an error message, or null when saved. */
  saveProfile: (profile: Profile) => Promise<string | null>;
};

/** Row of the `profiles` table. Numeric columns can arrive as text. */
type ProfileRow = {
  name: string;
  age: number | null;
  sex: Profile["sex"];
  height_cm: number | string | null;
  weight_kg: number | string | null;
  activity: Profile["activity"];
  kcal_goal: number;
  targets: Partial<Profile["targets"]>;
};

const numberOrNull = (value: number | string | null) =>
  value === null ? null : Number(value);

const fromRow = (row: ProfileRow): Profile => ({
  name: row.name,
  age: row.age,
  sex: row.sex,
  heightCm: numberOrNull(row.height_cm),
  weightKg: numberOrNull(row.weight_kg),
  activity: row.activity,
  kcalGoal: row.kcal_goal,
  // Defaults fill in any nutrient added to the app after the row was saved.
  targets: { ...defaultTargets, ...row.targets },
});

const ProfileContext = createContext<ProfileStore | null>(null);

/**
 * Who the user is and their daily targets, from the `profiles` table.
 * A user with no saved row gets the default targets.
 */
export function ProfileProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { userId } = useAuth();
  const [profile, setProfile] = useState(defaultProfile);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setProfile(defaultProfile);
      return;
    }
    let current = true;
    setLoading(true);
    createClient()
      .from("profiles")
      .select("name, age, sex, height_cm, weight_kg, activity, kcal_goal, targets")
      .maybeSingle()
      .then(({ data }) => {
        if (!current) return;
        setProfile(data ? fromRow(data as ProfileRow) : defaultProfile);
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [userId]);

  const store = useMemo<ProfileStore>(
    () => ({
      profile,
      loading,
      saveProfile: async (next) => {
        if (!userId) return "Sign in to save your profile.";
        const { error } = await createClient().from("profiles").upsert({
          user_id: userId,
          name: next.name,
          age: next.age,
          sex: next.sex,
          height_cm: next.heightCm,
          weight_kg: next.weightKg,
          activity: next.activity,
          kcal_goal: next.kcalGoal,
          targets: next.targets,
          updated_at: new Date().toISOString(),
        });
        if (error) return error.message;
        setProfile(next);
        return null;
      },
    }),
    [profile, loading, userId],
  );

  return (
    <ProfileContext.Provider value={store}>{children}</ProfileContext.Provider>
  );
}

export function useProfile(): ProfileStore {
  const store = useContext(ProfileContext);
  if (!store) throw new Error("useProfile must be used inside ProfileProvider");
  return store;
}
