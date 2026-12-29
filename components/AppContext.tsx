"use client";

import { createContext, useContext, useMemo } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  DEFAULT_BEAR_PAIR,
  DEFAULT_SETTINGS,
} from "@/lib/constants";
import { getJSON, setJSON, uid } from "@/lib/storage";
import type { Activity, AppSettings, BearPair } from "@/lib/types";
import { setSoundEnabled } from "@/lib/sound";

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  bears: BearPair;
  updateBear: (who: "yours" | "partner", patch: Partial<BearPair["yours"]>) => void;
  addActivity: (text: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { value: settings, set: setSettings } = useLocalStorage<AppSettings>(
    "settings",
    DEFAULT_SETTINGS
  );
  const { value: bears, set: setBears } = useLocalStorage<BearPair>(
    "bears",
    DEFAULT_BEAR_PAIR
  );

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      setSoundEnabled(next.soundEnabled);
      return next;
    });
  };

  const updateBear = (who: "yours" | "partner", patch: Partial<BearPair["yours"]>) => {
    setBears((prev) => ({ ...prev, [who]: { ...prev[who], ...patch } }));
  };

  const addActivity = (text: string) => {
    const key = "activities";
    const list = getJSON<Activity[]>(key, []);
    const next = [{ id: uid(), text, createdAt: Date.now() }, ...list].slice(0, 30);
    setJSON(key, next);
  };

  const value = useMemo(
    () => ({ settings, updateSettings, bears, updateBear, addActivity }),
    [settings, bears]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
