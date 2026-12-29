"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  ChevronLeft,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  Reply,
  Save,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { FeaturedLetter } from "@/components/FeaturedLetter";
import { Envelope } from "@/components/Envelope";
import { useLetters } from "@/hooks/useCloud";
import { useCouple } from "@/components/CoupleProvider";
import { useApp } from "@/components/AppContext";
import { LETTER_CATEGORIES } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { sounds } from "@/lib/sound";
import type { Letter, LetterCategory } from "@/lib/types";

type CloudLetter = Letter & { status?: string; senderId?: string; recipientId?: string };
type View =
  | { name: "list" }
  | { name: "featured" }
  | { name: "detail"; letter: CloudLetter }
  | { name: "compose"; replyTo?: CloudLetter; draftLetter?: CloudLetter }
  | { name: "archive" };

const EMPTY_FORM = { title: "", body: "", category: "love" as LetterCategory, draft: false };

export default function LettersPage() {
  const { letters, save, markRead, setStatus, remove, unreadIncoming, loading } = useLetters();
  const { member, partner, configured } = useCouple();
  const { settings } = useApp();
  const [view, setView] = useState<View>({ name: "list" });
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [showDrafts, setShowDrafts] = useState(false);
  const [showArchive, setShowArchive] = useState(false);

  const myName = member?.display_name ?? settings.yourName;
  const theirName = partner?.display_name ?? settings.partnerName;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return letters.filter((l) => {
      const isDraft = l.draft || l.status === "draft";
      const isArchived = l.status === "archived";
      if (showDrafts) {
        if (!isDraft || l.from !== "you") return false;
      } else {
        if (isDraft || isArchived !== showArchive) return false;
      }
      if (category !== "all" && l.category !== category) return false;
      if (q && !`${l.title} ${l.body}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [letters, category, search, showDrafts, showArchive]);

  const drafts = letters.filter((l) => (l.draft || l.status === "draft") && l.from === "you");
  const archived = letters.filter((l) => l.status === "archived");

  const openLetter = (l: CloudLetter) => {
    if (l.draft || l.status === "draft") {
      setView({ name: "compose", draftLetter: l });
    } else {
      setView({ name: "detail", letter: l });
      if (!l.read) void markRead(l.id);
    }
    sounds.click();
  };

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {view.name === "list" && (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
            <header className="text-center">
              <h1 className="flex items-center justify-center gap-2 text-2xl font-extrabold sm:text-3xl">
                <Mail className="text-blush-deep" /> Хайрын захидал
              </h1>
              <p className="mt-1 text-sm text-night/60">
                {myName} ↔ {theirName}
                {unreadIncoming > 0 && (
                  <span className="ml-2 rounded-full bg-blush px-2 py-0.5 text-[11px] font-extrabold text-night">
                    {unreadIncoming} шинэ
                  </span>
                )}
              </p>
              {!configured && (
                <p className="mt-1 text-[11px] text-night/45">Local горим — cloud sync идэвхгүй</p>
              )}
            </header>

            {/* Featured letter banner */}
            <button
              onClick={() => setView({ name: "featured" })}
              className="card group relative w-full overflow-hidden text-left transition-transform hover:scale-[1.01]"
            >
              <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-blush/50 blur-2xl" />
              <div className="flex items-center gap-4">
                <motion.span
                  className="text-4xl"
                  animate={{ rotate: [0, 8, -6, 0] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  💌
                </motion.span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-blush-deep">Онцгой захидал</p>
                  <p className="text-lg font-extrabold">Миний хайртай Отгонжаргалдаа... ♡</p>
                  <p className="text-xs text-night/50">Байнга хадгалагдсан · дарж нээх</p>
                </div>
                <MailOpen size={20} className="ml-auto text-lavender-deep transition-transform group-hover:scale-125" />
              </div>
            </button>

            {/* toolbar */}
            <div className="space-y-3">
              <div className="relative">
                <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-night/35" />
                <input
                  className="input !pl-10"
                  placeholder="Захидал хайх..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {LETTER_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setCategory(c.id); sounds.click(); }}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                        category === c.id ? "bg-night text-cream" : "bg-white/60 text-night/70 hover:bg-white"
                      }`}
                    >
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setShowDrafts((d) => !d); setShowArchive(false); sounds.click(); }}
                    className={`btn-ghost !px-3 !py-1.5 text-xs ${showDrafts ? "!bg-lavender-light" : ""}`}
                  >
                    <Save size={13} /> Ноорог {drafts.length > 0 && `(${drafts.length})`}
                  </button>
                  <button
                    onClick={() => { setShowArchive((a) => !a); setShowDrafts(false); sounds.click(); }}
                    className={`btn-ghost !px-3 !py-1.5 text-xs ${showArchive ? "!bg-lavender-light" : ""}`}
                  >
                    <Archive size={13} /> Архив {archived.length > 0 && `(${archived.length})`}
                  </button>
                  <button onClick={() => setView({ name: "compose" })} className="btn-primary !px-4 !py-1.5 text-xs">
                    <Plus size={14} /> Шинэ захидал
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="card py-12 text-center text-sm text-night/50">Ачаалж байна... ♡</div>
            ) : visible.length === 0 ? (
              <div className="card py-12 text-center">
                <p className="text-4xl">📭</p>
                <p className="mt-2 text-sm font-bold text-night/60">
                  {showDrafts ? "Ноорог байхгүй байна." : showArchive ? "Архивт захидал байхгүй." : "Энэ шүүлтэнд захидал байхгүй."}
                </p>
                <button onClick={() => setView({ name: "compose" })} className="btn-primary mt-4">
                  <Plus size={15} /> Эхний захидлаа бич
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {visible.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => openLetter(l)}
                    className={`card group text-left transition-transform hover:scale-[1.02] ${
                      !l.read && !l.draft && l.from === "partner" ? "ring-2 ring-blush/70" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{l.draft || l.status === "draft" ? "📝" : l.from === "partner" && !l.read ? "💌" : "✉️"}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-extrabold">{l.title || "(Гарчиггүй)"}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-night/55">{l.body}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-bold text-night/45">
                          <span className="chip !px-2 !py-0.5">
                            {LETTER_CATEGORIES.find((c) => c.id === l.category)?.emoji}{" "}
                            {LETTER_CATEGORIES.find((c) => c.id === l.category)?.label}
                          </span>
                          <span>{l.from === "you" ? myName : theirName}</span>
                          {configured && <span>→ {l.from === "you" ? theirName : myName}</span>}
                          <span>·</span>
                          <span>{formatDateTime(l.createdAt)}</span>
                          {!l.read && !l.draft && l.status !== "draft" && <span className="h-2 w-2 rounded-full bg-blush-deep" />}
                          {l.status === "archived" && <span className="chip !px-2 !py-0.5">архив</span>}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {view.name === "featured" && (
          <motion.div key="featured" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
            <BackButton onClick={() => setView({ name: "list" })} />
            <FeaturedLetter />
          </motion.div>
        )}

        {view.name === "detail" && (
          <LetterDetail
            key={view.letter.id}
            letter={view.letter}
            myName={myName}
            theirName={theirName}
            onBack={() => setView({ name: "list" })}
            onReply={() => setView({ name: "compose", replyTo: view.letter })}
            onArchive={() => {
              void setStatus(view.letter.id, "archived");
              sounds.click();
              setView({ name: "list" });
            }}
            onDelete={() => {
              void remove(view.letter.id);
              sounds.pop();
              setView({ name: "list" });
            }}
          />
        )}

        {view.name === "compose" && (
          <ComposeForm
            key={view.draftLetter?.id ?? view.replyTo?.id ?? "new"}
            replyTo={view.replyTo}
            draftLetter={view.draftLetter}
            myName={myName}
            theirName={theirName}
            onSave={save}
            onBack={() => setView({ name: "list" })}
            onSaved={() => {
              sounds.win();
              setView({ name: "list" });
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn-ghost !px-4 !py-2 text-xs">
      <ChevronLeft size={15} /> Буцах
    </button>
  );
}

function LetterDetail({
  letter,
  myName,
  theirName,
  onBack,
  onReply,
  onArchive,
  onDelete,
}: {
  letter: CloudLetter;
  myName: string;
  theirName: string;
  onBack: () => void;
  onReply: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const [opened, setOpened] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const paragraphs = letter.body.split(/\n+/).filter((p) => p.trim());

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {letter.from === "partner" && !letter.read && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto w-fit rounded-full bg-blush px-4 py-1.5 text-xs font-extrabold text-night shadow-heart"
        >
          💌 Чамд шинэ захиа ирлээ!
        </motion.div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <BackButton onClick={onBack} />
        <div className="flex gap-2">
          <button onClick={onReply} className="btn-primary !px-4 !py-2 text-xs">
            <Reply size={14} /> Хариулах
          </button>
          <button onClick={onArchive} className="btn-ghost !px-3 !py-2 text-xs">
            <Archive size={14} /> Архив
          </button>
          <button
            onClick={() => (confirmDelete ? onDelete() : (setConfirmDelete(true), sounds.click()))}
            className="btn-ghost !px-3 !py-2 text-xs !text-blush-deep"
          >
            <Trash2 size={14} /> {confirmDelete ? "Итгэлтэй юу?" : ""}
          </button>
        </div>
      </div>

      {!opened ? (
        <Envelope
          title={letter.title}
          subtitle={`${letter.from === "you" ? myName : theirName} · ${formatDateTime(letter.createdAt)}`}
          onOpen={() => setOpened(true)}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="letter-paper relative mx-auto max-w-2xl rounded-2xl border border-lavender/40 p-6 shadow-soft sm:p-10"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-lavender/30 pb-4">
            <div>
              <h2 className="font-hand text-3xl text-night sm:text-4xl">{letter.title || "(Гарчиггүй)"}</h2>
              <p className="mt-1 text-xs text-night/50">
                {letter.from === "you" ? myName : theirName} → {letter.from === "you" ? theirName : myName} · {formatDateTime(letter.createdAt)}
                {letter.from === "you" && letter.read && <span className="ml-2 text-emerald-600">· уншсан ✓</span>}
              </p>
            </div>
            <button onClick={() => setOpened(false)} className="btn-ghost !px-3 !py-1.5 text-xs">
              <Mail size={13} /> Хаах
            </button>
          </div>
          <div className="space-y-4">
            {paragraphs.map((p, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.18 }}
                className="font-hand text-2xl leading-relaxed text-night/85"
              >
                {p}
              </motion.p>
            ))}
          </div>
          <div className="mt-8 flex items-center justify-between">
            <button onClick={onReply} className="btn-ghost !px-4 !py-2 text-xs">
              <Reply size={14} /> Хариулах
            </button>
            <p className="font-hand text-3xl text-blush-deep">∞ ♡</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

function ComposeForm({
  replyTo,
  draftLetter,
  myName,
  theirName,
  onSave,
  onBack,
  onSaved,
}: {
  replyTo?: CloudLetter;
  draftLetter?: CloudLetter;
  myName: string;
  theirName: string;
  onSave: ReturnType<typeof useLetters>["save"];
  onBack: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() =>
    draftLetter
      ? {
          id: draftLetter.id,
          title: draftLetter.title === "(Гарчиггүй)" ? "" : draftLetter.title,
          body: draftLetter.body,
          category: draftLetter.category,
          draft: true,
        }
      : replyTo
        ? {
            title: `Re: ${replyTo.title}`,
            body: "",
            category: replyTo.category === "all" ? "other" : replyTo.category,
            draft: false,
          }
        : { ...EMPTY_FORM }
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (draft: boolean) => {
    setError("");
    if (!draft && !form.title.trim()) return setError("Гарчиг оруулна уу.");
    if (!draft && !form.body.trim()) return setError("Захидлын текст оруулна уу.");
    if (form.body.length > 20000) return setError("Текст хэт урт байна (20000 тэмдэгт). ");
    setBusy(true);
    try {
      await onSave({
        id: draftLetter?.id,
        title: form.title.trim() || "(Гарчиггүй)",
        body: form.body,
        category: form.category,
        draft,
        replyToId: replyTo?.id,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Хадгалж чадсангүй");
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <BackButton onClick={onBack} />
        <h2 className="text-lg font-extrabold">
          {replyTo ? "💌 Хариу захидал" : draftLetter ? "📝 Ноорог засах" : "✍️ Шинэ захидал"}
        </h2>
      </div>

      {replyTo && (
        <div className="rounded-2xl bg-lavender-light/60 px-4 py-3 text-xs text-night/60">
          <span className="font-bold">Дурдалт:</span> {replyTo.title}
        </div>
      )}

      <div className="card space-y-4">
        <div>
          <label className="label">Гарчиг</label>
          <input
            className="input"
            value={form.title}
            maxLength={120}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Захидлын гарчиг..."
          />
        </div>

        <div>
          <label className="label">Ангилал</label>
          <div className="flex flex-wrap gap-1.5">
            {LETTER_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setForm({ ...form, category: c.id }); sounds.click(); }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                  form.category === c.id ? "bg-night text-cream" : "bg-white/60 text-night/70"
                }`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-lavender-light/50 px-4 py-2.5 text-xs text-night/60">
          ✉️ {myName} → {theirName}
        </div>

        <div>
          <label className="label">Захидлын текст</label>
          <textarea
            className="input min-h-[220px] resize-y font-hand !text-xl leading-relaxed"
            value={form.body}
            maxLength={20000}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="Сэтгэлээ бич..."
          />
          <p className="mt-1 text-right text-[10px] text-night/40">{form.body.length}/20000</p>
        </div>

        {error && <p className="text-sm font-bold text-blush-deep">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <button onClick={() => void submit(false)} disabled={busy} className="btn-primary flex-1">
            <Send size={15} /> Захиа илгээх ♡
          </button>
          <button onClick={() => void submit(true)} disabled={busy} className="btn-ghost flex-1">
            <Save size={15} /> Ноорог хадгалах
          </button>
        </div>
        <p className="text-center text-[11px] text-night/45">
          Ноорог зөвхөн танд харагдана. Илгээсний дараа {theirName}-д realtime хүрнэ.
        </p>
      </div>
    </motion.div>
  );
}
