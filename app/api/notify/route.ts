import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { z } from "zod";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { INTERACTION_LABELS } from "@/lib/constants";
import type { InteractionType } from "@/lib/supabase/database.types";

const PayloadSchema = z.object({
  kind: z.enum(["interaction", "letter", "letter_read", "game", "gift", "ring"]),
  interactionId: z.string().uuid().optional(),
  letterId: z.string().uuid().optional(),
  gameId: z.string().uuid().optional(),
  giftId: z.string().uuid().optional(),
  ringId: z.string().uuid().optional(),
});

const TITLES: Record<string, string> = {
  interaction: "OTGULLA-HUG ♡",
  letter: "Шинэ захидал 💌",
  letter_read: "Захидал уншигдлаа 👀",
  game: "Тоглоомын урилга 🎮",
  gift: "Шинэ бэлэг 🎁",
  ring: "Ring Ball 📳",
};

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = Buffer.from(b64, "base64").toString("binary");
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export async function POST(req: Request) {
  const supabase = createClient();
  if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = PayloadSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { kind, interactionId, letterId, gameId, giftId, ringId } = parsed.data;

  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT ?? "mailto:admin@otgulla.local";
  if (!vapidPublic || !vapidPrivate) {
    return NextResponse.json({ ok: false, reason: "vapid_not_configured" }, { status: 503 });
  }

  const service = createServiceClient();
  if (!service) return NextResponse.json({ ok: false }, { status: 503 });

  // Resolve the event + recipient from the DB (never trust the client).
  let recipientId: string | null = null;
  let title = TITLES[kind];
  let bodyText = "Шинэ мэдэгдэл ирлээ ♡";
  let url = "/";

  if (kind === "interaction" && interactionId) {
    const { data: row } = await service
      .from("love_interactions")
      .select("sender_id, type, couple_id")
      .eq("id", interactionId)
      .single();
    if (!row || row.sender_id !== user.id) return NextResponse.json({ ok: false }, { status: 403 });
    const { data: partner } = await service.rpc("couple_partner_id", { p_couple_id: row.couple_id });
    recipientId = partner ?? null;
    const meta = INTERACTION_LABELS[row.type as InteractionType];
    bodyText = `${meta?.notify ?? "Шинэ мэдэгдэл"}`;
    url = "/hug";
  } else if (kind === "letter" && letterId) {
    const { data: row } = await service
      .from("love_letters")
      .select("sender_id, recipient_id, title")
      .eq("id", letterId)
      .single();
    if (!row || row.sender_id !== user.id) return NextResponse.json({ ok: false }, { status: 403 });
    recipientId = row.recipient_id;
    bodyText = row.title ? `«${row.title}»` : "Шинэ захидал ирлээ!";
    url = "/letters";
  } else if (kind === "letter_read" && letterId) {
    const { data: row } = await service
      .from("love_letters")
      .select("sender_id, recipient_id, is_read")
      .eq("id", letterId)
      .single();
    // only the recipient (reader) may trigger this; notify the sender
    if (!row || row.recipient_id !== user.id || !row.is_read) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }
    recipientId = row.sender_id;
    bodyText = "Таны захидлыг уншлаа 👀";
    url = "/letters";
  } else if (kind === "game" && gameId) {
    const { data: row } = await service
      .from("games")
      .select("created_by, couple_id")
      .eq("id", gameId)
      .single();
    if (!row) return NextResponse.json({ ok: false }, { status: 404 });
    const { data: partner } = await service.rpc("couple_partner_id", { p_couple_id: row.couple_id });
    recipientId = partner ?? null;
    bodyText = "Танд XO тоглоомын урилга ирлээ!";
    url = "/games";
  } else if (kind === "gift" && giftId) {
    const { data: row } = await service
      .from("gifts")
      .select("sender_id, recipient_id, type")
      .eq("id", giftId)
      .single();
    if (!row || row.sender_id !== user.id) return NextResponse.json({ ok: false }, { status: 403 });
    recipientId = row.recipient_id;
    bodyText = "Танд шинэ бэлэг ирлээ! 🎁";
    url = "/gifts";
  } else if (kind === "ring" && ringId) {
    const { data: row } = await service
      .from("ring_events")
      .select("sender_id, couple_id, status")
      .eq("id", ringId)
      .single();
    if (!row || row.sender_id !== user.id || row.status !== "pending") {
      return NextResponse.json({ ok: false }, { status: 403 });
    }
    const { data: partner } = await service.rpc("couple_partner_id", { p_couple_id: row.couple_id });
    recipientId = partner ?? null;
    bodyText = "Чамайг дуудахыг хүсч байна 📳";
    url = "/";
  }

  if (!recipientId) return NextResponse.json({ ok: false, reason: "no_recipient" });

  const { data: subs } = await service
    .from("push_subscriptions")
    .select("id, endpoint, subscription")
    .eq("user_id", recipientId);

  if (!subs || subs.length === 0) return NextResponse.json({ ok: true, sent: 0 });

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const payload = JSON.stringify({ title, body: bodyText, url });
  const stale: string[] = [];
  let sent = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        const s = sub.subscription as unknown as { keys: { p256dh: string; auth: string } };
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: s.keys as { p256dh: string; auth: string } },
          payload
        );
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) stale.push(sub.id);
      }
    })
  );

  if (stale.length) {
    await service.from("push_subscriptions").delete().in("id", stale);
  }

  return NextResponse.json({ ok: true, sent });
}
