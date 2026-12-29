"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";
import type { Tables } from "@/lib/supabase/database.types";

export type CoupleMember = Tables<"couple_members">;

interface CoupleContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  member: CoupleMember | null;
  partner: CoupleMember | null;
  coupleId: string | null;
  members: CoupleMember[];
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const CoupleContext = createContext<CoupleContextValue | null>(null);

export function CoupleProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const router = useRouter();
  const [loading, setLoading] = useState(configured);
  const [user, setUser] = useState<User | null>(null);
  const [members, setMembers] = useState<CoupleMember[]>([]);
  const [coupleId, setCoupleId] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const {
      data: { user: u },
    } = await supabase.auth.getUser();
    setUser(u);
    if (!u) {
      setMembers([]);
      setCoupleId(null);
      return;
    }
    const { data: mems } = await supabase
      .from("couple_members")
      .select("*")
      .eq("user_id", u.id)
      .eq("is_active", true)
      .limit(1);
    const mine = mems?.[0];
    if (!mine) {
      setMembers([]);
      setCoupleId(null);
      return;
    }
    setCoupleId(mine.couple_id);
    const { data: all } = await supabase
      .from("couple_members")
      .select("*")
      .eq("couple_id", mine.couple_id)
      .eq("is_active", true);
    setMembers(all ?? [mine]);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    void refresh().finally(() => setLoading(false));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refresh();
    });
    return () => subscription.unsubscribe();
  }, [supabase, refresh]);

  const member = members.find((m) => m.user_id === user?.id) ?? null;
  const partner = members.find((m) => m.user_id !== user?.id) ?? null;

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setUser(null);
    setMembers([]);
    setCoupleId(null);
    router.push("/login");
    router.refresh();
  }, [supabase, router]);

  const value = useMemo<CoupleContextValue>(
    () => ({
      configured,
      loading,
      user,
      member,
      partner,
      coupleId,
      members,
      refresh,
      signOut,
    }),
    [configured, loading, user, member, partner, coupleId, members, refresh, signOut]
  );

  return <CoupleContext.Provider value={value}>{children}</CoupleContext.Provider>;
}

export function useCouple(): CoupleContextValue {
  const ctx = useContext(CoupleContext);
  if (!ctx) throw new Error("useCouple must be used within CoupleProvider");
  return ctx;
}
