"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";
import { useCouple } from "@/components/CoupleProvider";
import {
  getActivities,
  getBestScore,
  getInteractions,
  getLetters,
  getScores,
  markInteractionsRead,
  recordInteraction as recordLocalInteraction,
  saveLetter as saveLocalLetter,
  saveScore as saveLocalScore,
  deleteLetter as deleteLocalLetter,
  addActivity as addLocalActivity,
} from "@/lib/data";
import type {
  Activity,
  GameScore,
  Gift,
  HousePresence,
  HouseRoom,
  HouseShared,
  HouseSpot,
  Interaction,
  Letter,
  RingEvent,
  TeddyConfig,
} from "@/lib/types";
import { useApp as useAppSettings } from "@/components/AppContext";
import type { InteractionType, Json, Tables } from "@/lib/supabase/database.types";
import type { RealtimeChannel } from "@supabase/supabase-js";

/* ── shared helpers ─────────────────────────────────────────────── */

// Unique suffix per postgres_changes subscription — realtime-js reuses
// channels by topic, and calling .on() on an already-subscribed channel throws.
let channelSeq = 0;
const chanTopic = (base: string) => `${base}:${++channelSeq}`;

// Presence must share ONE channel topic per couple, but multiple components
// call usePresence(). Keep a refcounted singleton per user+couple.
type PresenceEntry = {
  channel: RealtimeChannel;
  listeners: Set<(ids: Set<string>) => void>;
  online: Set<string>;
};
const presenceRegistry = new Map<string, PresenceEntry>();

function getPresenceIds(channel: RealtimeChannel): Set<string> {
  const state = channel.presenceState();
  const ids = new Set<string>();
  Object.values(state).forEach((presences) =>
    presences.forEach((p) => {
      const uid = (p as { user_id?: string }).user_id ?? (p as { key?: string }).key;
      if (uid) ids.add(uid);
    })
  );
  return ids;
}

function notifyServer(kind: string, payload: Record<string, unknown>) {
  void fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, ...payload }),
  }).catch(() => {});
}

function logActivity(coupleId: string | null, actorId: string | null, eventType: string, metadata: Record<string, unknown> = {}) {
  const supabase = createClient();
  if (supabase && coupleId) {
    void supabase.from("activity_events").insert({
      couple_id: coupleId,
      actor_id: actorId,
      event_type: eventType,
      metadata: metadata as Json,
    });
  } else {
    addLocalActivity(`${eventType}`);
  }
}

/* ── presence ───────────────────────────────────────────────────── */

export function usePresence() {
  const { configured, coupleId, user } = useCouple();
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!configured || !coupleId || !user) return;
    const supabase = createClient();
    if (!supabase) return;

    const key = `${coupleId}:${user.id}`;
    let entry = presenceRegistry.get(key);
    if (!entry) {
      const channel = supabase.channel(`presence:${coupleId}`, {
        config: { presence: { key: user.id } },
      });
      entry = { channel, listeners: new Set(), online: new Set() };
      presenceRegistry.set(key, entry);
      const e = entry;
      channel
        .on("presence", { event: "sync" }, () => {
          e.online = getPresenceIds(channel);
          e.listeners.forEach((fn) => fn(e.online));
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel.track({ user_id: user.id, online_at: new Date().toISOString() });
          }
        });
    }

    const e = entry;
    const listener = (ids: Set<string>) => setOnlineIds(new Set(ids));
    e.listeners.add(listener);
    setOnlineIds(new Set(e.online));

    return () => {
      e.listeners.delete(listener);
      if (e.listeners.size === 0) {
        presenceRegistry.delete(key);
        void supabase.removeChannel(e.channel);
      }
    };
  }, [configured, coupleId, user]);

  return {
    isOnline: (userId: string | null | undefined) =>
      configured ? (userId ? onlineIds.has(userId) : false) : null,
    presenceReady: configured && onlineIds.size >= 0,
  };
}

/* ── interactions ───────────────────────────────────────────────── */

export function useInteractions() {
  const { configured, coupleId, user, member, partner } = useCouple();
  const [items, setItems] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setItems(getInteractions());
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("love_interactions")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false })
      .limit(200);
    setItems(
      (data ?? []).map((r) => ({
        id: r.id,
        kind: r.type,
        from: r.sender_id === user?.id ? "you" : "partner",
        message: r.message ?? undefined,
        createdAt: new Date(r.created_at).getTime(),
        read: r.read_at !== null,
        senderId: r.sender_id,
      }))
    );
    setLoading(false);
  }, [coupleId, user?.id]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`interactions:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "love_interactions", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const send = useCallback(
    async (kind: InteractionType, message?: string) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user) {
        recordLocalInteraction(kind as Interaction["kind"], { message });
        setItems(getInteractions());
        return;
      }
      const { data, error } = await supabase
        .from("love_interactions")
        .insert({ couple_id: coupleId, sender_id: user.id, type: kind, message: message ?? null })
        .select()
        .single();
      if (!error && data) {
        logActivity(coupleId, user.id, "interaction", { type: kind });
        notifyServer("interaction", { interactionId: data.id });
      }
      void load();
    },
    [coupleId, user, load]
  );

  const markAllRead = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId || !user) {
      markInteractionsRead();
      setItems(getInteractions());
      return;
    }
    await supabase
      .from("love_interactions")
      .update({ read_at: new Date().toISOString() })
      .eq("couple_id", coupleId)
      .neq("sender_id", user.id)
      .is("read_at", null);
    void load();
  }, [coupleId, user, load]);

  const unread = items.filter((i) => !i.read && i.from === "partner").length;

  return {
    items,
    loading,
    send,
    markAllRead,
    unread,
    senderName: member?.display_name ?? null,
    partnerName: partner?.display_name ?? null,
    partnerId: partner?.user_id ?? null,
    refresh: load,
  };
}

/* ── letters ────────────────────────────────────────────────────── */

type DbLetter = Tables<"love_letters">;

type CloudLetter = Letter & { dbId?: string; status?: string; senderId?: string; recipientId?: string };

function letterFromDb(r: DbLetter, myId?: string): CloudLetter {
  return {
    id: r.id,
    dbId: r.id,
    title: r.title,
    body: r.content,
    category: r.category,
    from: r.sender_id === myId ? "you" : "partner",
    createdAt: new Date(r.created_at).getTime(),
    draft: r.status === "draft",
    read: r.is_read,
    replyToId: r.reply_to_id ?? undefined,
    status: r.status,
    senderId: r.sender_id,
    recipientId: r.recipient_id ?? undefined,
  };
}

export function useLetters() {
  const { configured, coupleId, user, member, partner } = useCouple();
  const [letters, setLetters] = useState<CloudLetter[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setLetters(getLetters());
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("love_letters")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false })
      .limit(300);
    setLetters((data ?? []).map((r) => letterFromDb(r, user?.id)));
    setLoading(false);
  }, [coupleId, user?.id]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`letters:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "love_letters", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const unreadIncoming = letters.filter((l) => l.status === "sent" && !l.read && l.from === "partner").length;

  const save = useCallback(
    async (input: {
      id?: string;
      title: string;
      body: string;
      category: Letter["category"];
      draft: boolean;
      replyToId?: string;
    }) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user || !partner) {
        saveLocalLetter({
          id: input.id ?? `local-${Date.now()}`,
          title: input.title,
          body: input.body,
          category: input.category,
          from: "you",
          createdAt: Date.now(),
          draft: input.draft,
          read: false,
          replyToId: input.replyToId,
        });
        setLetters(getLetters());
        return;
      }
      const row = {
        couple_id: coupleId,
        sender_id: user.id,
        recipient_id: partner.user_id,
        reply_to_id: input.replyToId ?? null,
        title: input.title,
        content: input.body,
        category: (input.category === "all" ? "other" : input.category) as "love" | "apology" | "dream" | "memory" | "thankyou" | "other",
        status: (input.draft ? "draft" : "sent") as "draft" | "sent" | "archived",
      };
      if (input.id && !input.id.startsWith("local-")) {
        const { error } = await supabase.from("love_letters").update(row).eq("id", input.id);
        if (error) throw new Error(error.message);
      } else {
        const { data, error } = await supabase.from("love_letters").insert(row).select().single();
        if (error) throw new Error(error.message);
        if (data && !input.draft) {
          logActivity(coupleId, user.id, "letter_sent", { letterId: data.id });
          notifyServer("letter", { letterId: data.id });
        }
      }
      void load();
    },
    [coupleId, user, partner, load]
  );

  const markRead = useCallback(
    async (id: string) => {
      const supabase = createClient();
      if (!supabase) return;
      await supabase.from("love_letters").update({ is_read: true }).eq("id", id);
      notifyServer("letter_read", { letterId: id });
      void load();
    },
    [load]
  );

  const setStatus = useCallback(
    async (id: string, status: "sent" | "archived") => {
      const supabase = createClient();
      if (!supabase) return;
      await supabase.from("love_letters").update({ status }).eq("id", id);
      void load();
    },
    [load]
  );

  const remove = useCallback(
    async (id: string) => {
      const supabase = createClient();
      if (!supabase || id.startsWith("local-")) {
        deleteLocalLetter(id);
        setLetters(getLetters());
        return;
      }
      await supabase.from("love_letters").delete().eq("id", id);
      void load();
    },
    [load]
  );

  return {
    letters,
    loading,
    unreadIncoming,
    save,
    markRead,
    setStatus,
    remove,
    partnerId: partner?.user_id ?? null,
    partnerName: partner?.display_name ?? null,
    refresh: load,
  };
}

/* ── teddy bears ────────────────────────────────────────────────── */

export interface CloudBear extends TeddyConfig {
  ownerId: string;
  isYours: boolean;
}

export function useBears() {
  const { configured, coupleId, user } = useCouple();
  const { settings, bears: localBears, updateBear: updateLocalBear } = useAppSettings();
  const [bears, setBears] = useState<{ yours: TeddyConfig; partner: TeddyConfig }>({
    yours: localBears.yours,
    partner: localBears.partner,
  });
  const [ownerIds, setOwnerIds] = useState<{ yours?: string; partner?: string }>({});

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId || !user) {
      setBears(localBears);
      return;
    }
    const { data } = await supabase.from("teddy_bears").select("*").eq("couple_id", coupleId);
    const mine = (data ?? []).find((b) => b.owner_id === user.id);
    const theirs = (data ?? []).find((b) => b.owner_id !== user.id);
    const toConfig = (b?: Tables<"teddy_bears">): TeddyConfig =>
      b
        ? {
            name: b.name,
            furColor: b.fur_color,
            bellyColor: b.belly_color,
            shirtColor: b.shirt_color,
            accessory: b.accessory,
            accessoryColor: b.accessory_color,
          }
        : localBears.yours;
    setBears({
      yours: mine ? toConfig(mine) : { ...localBears.yours, name: "Мишка" },
      partner: theirs ? toConfig(theirs) : localBears.partner,
    });
    setOwnerIds({ yours: mine?.owner_id, partner: theirs?.owner_id });
  }, [coupleId, user, localBears]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`bears:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teddy_bears", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const updateBear = useCallback(
    async (who: "yours" | "partner", patch: Partial<TeddyConfig>) => {
      const supabase = createClient();
      const target = who === "yours" ? bears.yours : bears.partner;
      const merged = { ...target, ...patch };
      if (!supabase || !coupleId || !user || who === "partner") {
        if (who === "yours") updateLocalBear("yours", patch);
        else updateLocalBear("partner", patch);
        return;
      }
      const { error } = await supabase.from("teddy_bears").upsert(
        {
          couple_id: coupleId,
          owner_id: user.id,
          name: merged.name,
          fur_color: merged.furColor,
          belly_color: merged.bellyColor,
          shirt_color: merged.shirtColor,
          accessory: merged.accessory,
          accessory_color: merged.accessoryColor,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "couple_id,owner_id" }
      );
      if (!error) void load();
    },
    [coupleId, user, bears, load, updateLocalBear]
  );

  const setBearMood = useCallback(
    async (mood: string) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user) return;
      await supabase
        .from("teddy_bears")
        .update({ mood: mood as Tables<"teddy_bears">["mood"], updated_at: new Date().toISOString() })
        .eq("couple_id", coupleId)
        .eq("owner_id", user.id);
      void load();
    },
    [coupleId, user, load]
  );

  // expose moods too
  const [moods, setMoods] = useState<{ yours: string; partner: string }>({ yours: "idle", partner: "idle" });
  useEffect(() => {
    const supabase = createClient();
    if (!supabase || !coupleId) return;
    void supabase.from("teddy_bears").select("owner_id,mood").eq("couple_id", coupleId).then(({ data }) => {
      if (!data) return;
      const mine = data.find((b) => b.owner_id === user?.id);
      const theirs = data.find((b) => b.owner_id !== user?.id);
      setMoods({ yours: mine?.mood ?? "idle", partner: theirs?.mood ?? "idle" });
    });
  }, [coupleId, user?.id]);

  return { bears, updateBear, setBearMood, moods, ownerIds, refresh: load };
}

// tiny indirection so useBears can reuse app settings without circular import issues

/* ── activity ───────────────────────────────────────────────────── */

const EVENT_TEXT: Record<string, string> = {
  interaction: "Хавсралт илгээгдлээ 💌",
  letter_sent: "Шинэ захидал илгээгдлээ 💌",
  letter_read: "Захидал уншигдлаа 👀",
  member_joined: "Шинэ гишүүн нэгдлээ 🤍",
  game_invite: "Тоглоом урих 🎮",
  game_score: "Шинэ оноо 🎯",
};

export function useActivity() {
  const { configured, coupleId } = useCouple();
  const [items, setItems] = useState<Activity[]>([]);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setItems(getActivities());
      return;
    }
    const { data } = await supabase
      .from("activity_events")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false })
      .limit(50);
    setItems(
      (data ?? []).map((r) => ({
        id: r.id,
        text: EVENT_TEXT[r.event_type] ?? r.event_type,
        createdAt: new Date(r.created_at).getTime(),
      }))
    );
  }, [coupleId]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`activity:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activity_events", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  return { items, refresh: load };
}

/* ── game scores ────────────────────────────────────────────────── */

export interface CloudScore extends GameScore {
  userId?: string;
}

export function useGameScores() {
  const { configured, coupleId, user } = useCouple();
  const [scores, setScores] = useState<CloudScore[]>([]);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setScores(getScores());
      return;
    }
    const { data } = await supabase
      .from("game_scores")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false })
      .limit(300);
    setScores(
      (data ?? []).map((r) => ({
        gameId: r.game_type,
        best: r.score,
        updatedAt: new Date(r.created_at).getTime(),
        detail: typeof r.detail === "object" && r.detail ? JSON.stringify(r.detail) : undefined,
        userId: r.user_id,
      })) as CloudScore[]
    );
  }, [coupleId]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`scores:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "game_scores", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const submitScore = useCallback(
    async (gameType: "heart-catcher" | "memory" | "bloom" | "signal", score: number, detail?: Record<string, unknown>) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user) {
        saveLocalScore(gameType, score, detail ? JSON.stringify(detail) : undefined);
        setScores(getScores());
        return;
      }
      await supabase.from("game_scores").insert({
        couple_id: coupleId,
        user_id: user.id,
        game_type: gameType,
        score,
        detail: (detail ?? null) as Json,
      });
      logActivity(coupleId, user.id, "game_score", { game: gameType, score });
      void load();
    },
    [coupleId, user, load]
  );

  const bestFor = useCallback(
    (gameType: string, userId?: string) => {
      const mine = scores.filter((s) => s.gameId === gameType && (!userId || s.userId === userId));
      return mine.length ? Math.max(...mine.map((s) => s.best)) : 0;
    },
    [scores]
  );

  return { scores, submitScore, bestFor, refresh: load };
}

/* ── XO game ────────────────────────────────────────────────────── */

export interface XoGame {
  id: string;
  status: "active" | "finished" | "cancelled";
  board: ("X" | "O" | null)[];
  players: { X?: string; O?: string };
  turnUserId: string | null;
  winner?: "X" | "O" | "draw";
  createdBy: string;
}

export function useXoGame() {
  const { configured, coupleId, user } = useCouple();
  const [games, setGames] = useState<XoGame[]>([]);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setGames([]);
      return;
    }
    const { data } = await supabase
      .from("games")
      .select("*")
      .eq("couple_id", coupleId)
      .eq("game_type", "xo")
      .order("created_at", { ascending: false })
      .limit(10);
    setGames(
      (data ?? []).map((g) => {
        const state = (g.state ?? {}) as { board?: ("X" | "O" | null)[]; players?: { X?: string; O?: string }; winner?: "X" | "O" | "draw" };
        return {
          id: g.id,
          status: g.status,
          board: Array.isArray(state.board) && state.board.length === 9 ? state.board : Array(9).fill(null),
          players: state.players ?? {},
          turnUserId: g.current_turn_user_id,
          winner: state.winner,
          createdBy: g.created_by,
        };
      })
    );
  }, [coupleId]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`xo:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "games", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const createGame = useCallback(async (): Promise<XoGame | null> => {
    const supabase = createClient();
    if (!supabase || !coupleId || !user) return null;
    const { data, error } = await supabase
      .from("games")
      .insert({
        couple_id: coupleId,
        game_type: "xo",
        created_by: user.id,
        state: { board: Array(9).fill(null), players: { X: user.id }, turn: "X" },
        current_turn_user_id: user.id,
      })
      .select()
      .single();
    if (error || !data) return null;
    logActivity(coupleId, user.id, "game_invite", { game: "xo" });
    notifyServer("game", { gameId: data.id });
    void load();
    return {
      id: data.id,
      status: "active",
      board: Array(9).fill(null),
      players: { X: user.id },
      turnUserId: user.id,
      createdBy: user.id,
    };
  }, [coupleId, user, load]);

  const joinGame = useCallback(
    async (gameId: string) => {
      const supabase = createClient();
      if (!supabase || !user) return;
      const { data: row } = await supabase.from("games").select("state").eq("id", gameId).single();
      const state = (row?.state ?? {}) as { board?: unknown; players?: { X?: string; O?: string }; turn?: string };
      if (state.players?.O) return; // already joined
      const players = { ...(state.players ?? {}), O: user.id };
      await supabase
        .from("games")
        .update({ state: { ...state, players } as Json, updated_at: new Date().toISOString() })
        .eq("id", gameId)
        .eq("status", "active");
      void load();
    },
    [games, user, load]
  );

  const makeMove = useCallback(
    async (gameId: string, position: number) => {
      const supabase = createClient();
      if (!supabase) return;
      const { data, error } = await supabase.rpc("xo_make_move", {
        p_game_id: gameId,
        p_position: position,
      });
      if (error) return; // not your turn / invalid — UI will resync via realtime
      void data;
      void load();
    },
    [load]
  );

  const myMark = useCallback(
    (game: XoGame): "X" | "O" | null => {
      if (!user) return null;
      if (game.players.X === user.id) return "X";
      if (game.players.O === user.id) return "O";
      return null;
    },
    [user]
  );

  return { games, createGame, joinGame, makeMove, myMark, refresh: load };
}

/* ── shared house ────────────────────────────────────────────────── */

export function useHouse() {
  const { configured, coupleId, user, member, partner } = useCouple();
  const [presence, setPresence] = useState<HousePresence[]>([]);
  const [shared, setShared] = useState<HouseShared | null>(null);
  const [loading, setLoading] = useState(true);
  const lastWrite = useRef(0);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setLoading(false);
      return;
    }
    const [pRes, sRes] = await Promise.all([
      supabase.from("house_presence").select("*").eq("couple_id", coupleId),
      supabase.from("house_shared").select("*").eq("couple_id", coupleId).maybeSingle(),
    ]);
    setPresence(
      (pRes.data ?? []).map((r) => ({
        coupleId: r.couple_id,
        userId: r.user_id,
        room: r.room as HouseRoom,
        spot: r.spot as HouseSpot,
        activity: r.activity as HousePresence["activity"],
        updatedAt: new Date(r.updated_at).getTime(),
      }))
    );
    if (sRes.data) {
      setShared({
        coupleId: sRes.data.couple_id,
        musicUrl: sRes.data.music_url,
        musicTitle: sRes.data.music_title,
        activity: (sRes.data.activity as HouseShared["activity"]) ?? null,
        updatedBy: sRes.data.updated_by,
        updatedAt: new Date(sRes.data.updated_at).getTime(),
      });
    }
    setLoading(false);
  }, [coupleId]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`house:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "house_presence", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "house_shared", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  // heartbeat: mark self online in the house (throttled)
  const beat = useCallback(
    async (patch?: Partial<Pick<HousePresence, "room" | "spot" | "activity">>) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user) return;
      const now = Date.now();
      if (now - lastWrite.current < 800 && !patch) return;
      lastWrite.current = now;
      const existing = presence.find((p) => p.userId === user.id);
      await supabase.from("house_presence").upsert({
        couple_id: coupleId,
        user_id: user.id,
        room: patch?.room ?? existing?.room ?? "living",
        spot: patch?.spot ?? existing?.spot ?? "door",
        activity: patch?.activity ?? existing?.activity ?? "idle",
        updated_at: new Date().toISOString(),
      });
    },
    [coupleId, user, presence]
  );

  const move = useCallback(
    async (room: HouseRoom, spot: HouseSpot, activity?: HousePresence["activity"]) => {
      await beat({ room, spot, activity });
      void load();
    },
    [beat, load]
  );

  const setActivity = useCallback(
    async (activity: HousePresence["activity"]) => {
      const mine = presence.find((p) => p.userId === user?.id);
      await beat({ activity, room: mine?.room, spot: mine?.spot });
      void load();
    },
    [beat, load, presence, user?.id]
  );

  const updateShared = useCallback(
    async (patch: Partial<Pick<HouseShared, "musicUrl" | "musicTitle" | "activity">>) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user) return;
      const row = {
        couple_id: coupleId,
        music_url: patch.musicUrl === undefined ? shared?.musicUrl ?? null : patch.musicUrl,
        music_title: patch.musicTitle === undefined ? shared?.musicTitle ?? null : patch.musicTitle,
        activity: patch.activity === undefined ? (shared?.activity ?? null) : patch.activity,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      };
      await supabase.from("house_shared").upsert(row);
      void load();
    },
    [coupleId, user, shared, load]
  );

  const myPresence = presence.find((p) => p.userId === user?.id) ?? null;
  const partnerPresence = presence.find((p) => p.userId !== user?.id) ?? null;

  return {
    presence,
    shared,
    loading,
    myPresence,
    partnerPresence,
    partner,
    member,
    move,
    beat,
    setActivity,
    updateShared,
    refresh: load,
  };
}

/* ── gifts ────────────────────────────────────────────────────────── */

export function useGifts() {
  const { configured, coupleId, user, member, partner } = useCouple();
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("gifts")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false })
      .limit(100);
    setGifts(
      (data ?? []).map((r) => ({
        id: r.id,
        coupleId: r.couple_id,
        senderId: r.sender_id,
        senderName:
          r.sender_id === user?.id
            ? member?.display_name ?? "Та"
            : partner?.display_name ?? "Хайртай",
        recipientId: r.recipient_id,
        type: r.type as Gift["type"],
        message: r.message,
        openedAt: r.opened_at ? new Date(r.opened_at).getTime() : null,
        createdAt: new Date(r.created_at).getTime(),
      }))
    );
    setLoading(false);
  }, [coupleId, user?.id, member?.display_name, partner?.display_name]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`gifts:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "gifts", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const send = useCallback(
    async (type: Gift["type"], message: string) => {
      const supabase = createClient();
      if (!supabase || !coupleId || !user || !partner) return null;
      const { data, error } = await supabase
        .from("gifts")
        .insert({
          couple_id: coupleId,
          sender_id: user.id,
          recipient_id: partner.user_id,
          type,
          message,
        })
        .select()
        .single();
      if (error || !data) return null;
      logActivity(coupleId, user.id, "gift_sent", { type });
      notifyServer("gift", { giftId: data.id });
      void load();
      return data.id as string;
    },
    [coupleId, user, partner, load]
  );

  const open = useCallback(
    async (id: string) => {
      const supabase = createClient();
      if (!supabase) return;
      await supabase.from("gifts").update({ opened_at: new Date().toISOString() }).eq("id", id);
      void load();
    },
    [load]
  );

  const received = gifts.filter((g) => g.recipientId === user?.id || (!g.recipientId && g.senderId !== user?.id));
  const sent = gifts.filter((g) => g.senderId === user?.id);
  const unreadGifts = received.filter((g) => !g.openedAt).length;

  return { gifts, received, sent, unreadGifts, loading, send, open, refresh: load };
}

/* ── ring ball ────────────────────────────────────────────────────── */

export function useRingEvents() {
  const { configured, coupleId, user, member, partner } = useCouple();
  const [events, setEvents] = useState<RingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !coupleId) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("ring_events")
      .select("*")
      .eq("couple_id", coupleId)
      .order("created_at", { ascending: false })
      .limit(50);
    setEvents(
      (data ?? []).map((r) => ({
        id: r.id,
        coupleId: r.couple_id,
        senderId: r.sender_id,
        senderName: r.sender_id === user?.id ? member?.display_name ?? "Та" : partner?.display_name ?? "Хайртай",
        message: r.message,
        status: r.status as RingEvent["status"],
        createdAt: new Date(r.created_at).getTime(),
        respondedAt: r.responded_at ? new Date(r.responded_at).getTime() : undefined,
      }))
    );
    setLoading(false);
  }, [coupleId, user?.id, member?.display_name, partner?.display_name]);

  useEffect(() => {
    void load();
    if (!configured || !coupleId) return;
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(chanTopic(`ring:${coupleId}`))
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ring_events", filter: `couple_id=eq.${coupleId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [configured, coupleId, load]);

  const ring = useCallback(async (message: string) => {
    const supabase = createClient();
    if (!supabase) return { ok: false as const, error: "offline" };
    const { data, error } = await supabase.rpc("send_ring", { p_message: message });
    if (error) {
      const map: Record<string, string> = {
        rate_limited: "Хэтэрхий түр хүлээнэ үү (90 сек)",
        not_in_couple: "Couple-тэй байх шаардлагатай",
      };
      return { ok: false as const, error: map[error.message] ?? error.message };
    }
    notifyServer("ring", { ringId: data });
    void load();
    return { ok: true as const };
  }, [load]);

  const respond = useCallback(
    async (id: string, accept: boolean) => {
      const supabase = createClient();
      if (!supabase) return;
      await supabase.rpc("respond_ring", { p_ring_id: id, p_accept: accept });
      void load();
    },
    [load]
  );

  const pendingForMe = events.find((e) => e.status === "pending" && e.senderId !== user?.id) ?? null;
  const myLastRing = events.find((e) => e.senderId === user?.id) ?? null;

  return { events, pendingForMe, myLastRing, loading, ring, respond, refresh: load };
}
