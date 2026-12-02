"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-store";
import { foodFromRow, type Food, type FoodRow, type NewFood } from "@/lib/foods";
import { createClient } from "@/utils/supabase/client";

type FoodStore = {
  foods: Food[];
  loading: boolean;
  /** Set when the list could not be loaded. */
  error: string | null;
  /** Saves the foods. Returns an error message, or null when saved. */
  addFoods: (foods: NewFood[]) => Promise<string | null>;
  /** Removes one of the user's own foods. Returns an error message or null. */
  removeFood: (id: number) => Promise<string | null>;
};

const FoodContext = createContext<FoodStore | null>(null);

/**
 * Saved foods from the `foods` table, shared by the Meals and Today pages:
 * the built-in list plus the signed-in user's own foods.
 */
export function FoodProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { userId } = useAuth();
  const [foods, setFoods] = useState<Food[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setFoods([]);
      return;
    }
    let current = true;
    setLoading(true);
    createClient()
      .from("foods")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (!current) return;
        setFoods(((data ?? []) as FoodRow[]).map(foodFromRow));
        setError(error?.message ?? null);
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [userId]);

  const store = useMemo<FoodStore>(
    () => ({
      foods,
      loading,
      error,
      addFoods: async (list) => {
        if (list.length === 0) return null;
        const { data, error } = await createClient()
          .from("foods")
          .insert(list)
          .select();
        if (error) return error.message;
        const added = (data as FoodRow[]).map(foodFromRow);
        setFoods((prev) => [...added, ...prev]);
        return null;
      },
      removeFood: async (id) => {
        const { error } = await createClient().from("foods").delete().eq("id", id);
        if (error) return error.message;
        setFoods((prev) => prev.filter((f) => f.id !== id));
        return null;
      },
    }),
    [foods, loading, error],
  );

  return <FoodContext.Provider value={store}>{children}</FoodContext.Provider>;
}

export function useFoods(): FoodStore {
  const store = useContext(FoodContext);
  if (!store) throw new Error("useFoods must be used inside FoodProvider");
  return store;
}
