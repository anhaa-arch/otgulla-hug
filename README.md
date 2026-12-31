# OTGULLA-HUG ♡

**A LITTLE UNIVERSE MADE FOR TWO.**

A real-time romantic web app for two — Mongolia ❤️ South Korea. Built with Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, Supabase (Auth + Postgres + Realtime) and Web Push.

## Stack

- **Next.js 14** App Router + TypeScript + Tailwind CSS
- **Supabase** — email/password auth, Postgres with Row Level Security, Realtime subscriptions & presence
- **Web Push** — service worker (`public/sw.js`) + VAPID keys, notifications via `/api/notify`
- **localStorage** — only for UI preferences and local fallback when Supabase isn't configured

## Pages

| Route        | What it does                                                              |
| ------------ | ------------------------------------------------------------------------- |
| `/`          | Dashboard — greeting, MN/KR clocks, avatars, bears, presence, quick hug   |
| `/login` `/signup` `/forgot-password` `/reset-password` `/onboarding` | Auth + couple setup |
| `/teddy`     | Each member customizes their own bear — changes sync in real time         |
| `/hug`       | 7 interaction types, realtime delivery, presence, unread badges           |
| `/games`     | Heart Catcher, Memory Match, Roadmap (romantic journey) + XO Together      |
| `/letters`   | Send/receive/reply/archive/search letters, drafts stay private            |
| `/christmas` | Snowfall, tree, lights, gifts, NY countdown & letter, music toggle (off)  |
| `/profile`   | Name, avatar, password, theme, push settings, invite code, export, delete |

## Setup

### 1. Install

```bash
npm install
cp .env.example .env.local   # then fill in values
```

### 2. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor** → run `supabase/migrations/0001_init.sql`, then `0002_rotate_invite.sql`, then `0003_house_gifts_ring.sql`, then `0004_game_types.sql`.
3. **Project Settings → API** → copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable/anon key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Secret/service_role key → `SUPABASE_SERVICE_ROLE_KEY` (server only)
4. **Authentication → URL Configuration** → add your site URL and redirect URLs:
   - `http://localhost:3000/**` for dev
   - `https://<your-app>.vercel.app/**` for production

### 3. Web Push (optional but recommended)

```bash
npx web-push generate-vapid-keys
```

Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT=mailto:you@example.com`.

### 4. Run

```bash
npm run dev
```

Without `NEXT_PUBLIC_SUPABASE_URL` the app still works in a local-only mode (localStorage fallback) — no fake online status is shown.

## Creating the couple

1. Sign up → onboarding → **"Couple үүсгэх"** → you get a private invite code.
2. Send the code to Otgonjargal.
3. She signs up → onboarding → **"Couple-д нэгдэх"** → enters the code → the two-member limit is enforced server-side via the `redeem_invite` RPC.

## Deploy

### GitHub

```bash
git init
git add .
git commit -m "OTGULLA-HUG initial"
git branch -M main
git remote add origin https://github.com/<you>/otgulla-hug.git
git push -u origin main
```

`.env.local` is gitignored — never commit secrets.

### Vercel

1. Import the repo on [vercel.com](https://vercel.com).
2. Add all env vars from `.env.example` in **Project Settings → Environment Variables**.
3. Deploy. Set `NEXT_PUBLIC_SITE_URL` if you use absolute URLs.
4. Update Supabase Auth redirect URLs to the production domain.

## Security notes

- RLS policies on every table — a user can only see their own couple's data.
- Invite codes are stored as SHA-256 hashes; redemption goes through a transactional RPC that enforces the 2-member limit.
- Draft letters are only visible to their author until sent.
- `SUPABASE_SERVICE_ROLE_KEY` and `VAPID_PRIVATE_KEY` are server-only.

## Notes

- "XO Together" supports two players on separate devices (realtime) plus same-device fallback.
- Push notifications require HTTPS and browser permission; iOS needs the app added to Home Screen.
- The featured Mongolian letter is in `lib/constants.ts` → `FEATURED_LETTER_BODY` (verbatim).
- Sounds are generated with the Web Audio API (no audio files).
- The Roadmap Game is a romantic journey through 7 levels with challenges and rewards.
