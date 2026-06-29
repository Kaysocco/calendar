# Operator OS — Setup

A personal dashboard: prospecting CRM with conversion analytics, content
pipeline, finance tracker, XP/rank gamification, and a Telegram voice note that
auto-files itself into the right section.

Stack: Next.js 16 (App Router) · Supabase (Postgres) · Groq Whisper · Claude ·
Vercel · Telegram. The browser never talks to Supabase directly — all DB access
runs server-side with the service-role key, behind a password gate.

---

## 1. Supabase (the database) — ~3 min

1. Create a free project at [supabase.com](https://supabase.com).
2. In the dashboard: **SQL Editor → New query**, paste the entire contents of
   [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
3. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** key (under "Project API keys", click reveal) →
     `SUPABASE_SERVICE_ROLE_KEY` *(this is secret — server only)*

## 2. Claude + Groq (the AI) — ~2 min

- **Claude**: get a key at [console.anthropic.com](https://console.anthropic.com)
  → `ANTHROPIC_API_KEY`. Used to classify each note into CRM / content / journal.
- **Groq**: get a key at [console.groq.com/keys](https://console.groq.com/keys)
  → `GROQ_API_KEY`. Used to transcribe voice notes (Whisper, free + fast).

## 3. Telegram bot (log from anywhere) — ~3 min

1. In Telegram, message [@BotFather](https://t.me/BotFather) → `/newbot`, follow
   the prompts. It gives you a **token** → `TELEGRAM_BOT_TOKEN`.
2. Generate two secrets in a terminal:
   ```bash
   openssl rand -hex 32   # -> AUTH_TOKEN
   openssl rand -hex 16   # -> TELEGRAM_WEBHOOK_SECRET
   ```

## 4. Env file

```bash
cp .env.local.example .env.local
```
Fill in every value from steps 1–3, plus pick an `APP_PASSWORD` (what you type to
log into the dashboard). Leave `TELEGRAM_ALLOWED_CHAT_ID` blank for now.

## 5. Run it locally

```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000), log in with `APP_PASSWORD`,
and the dashboard is live. Add a contact in the CRM to see the funnel populate.

## 6. Deploy + wire up Telegram — ~5 min

The Telegram webhook needs a public URL, so deploy first (Vercel is easiest):

1. Push this `dashboard/` folder to a Git repo and import it at
   [vercel.com/new](https://vercel.com/new) (or run `npx vercel`).
2. Add **all** the `.env.local` variables in Vercel → Project → Settings →
   Environment Variables. Deploy.
3. Point Telegram at your deployment:
   ```bash
   TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... \
   node scripts/register-webhook.mjs https://your-app.vercel.app
   ```
4. Send your bot any message, then visit
   `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy
   `result[0].message.chat.id`. Put it in `TELEGRAM_ALLOWED_CHAT_ID` (locally and
   in Vercel) and redeploy. Now only you can post to the bot.

### Make logging one tap on your phone
On iPhone, set the **Action Button** (or a Back Tap / shortcut) to open your
Telegram chat with the bot. Then: tap → hold to record → release. The note is
transcribed, classified, and filed before you put your phone down.

---

## How the voice pipeline routes things

You just talk naturally; Claude decides where it goes:

| You say… | Lands in |
|----------|----------|
| "Sent a DM to @jane on Instagram about the offer" | CRM → **DM Sent** |
| "Jane replied, wants to hop on a call Thursday" | CRM → **Call Booked** (+ note) |
| "Closed Marie, she signed the 3k retainer" | CRM → **Closed Won** |
| "Idea for a YouTube video on cold DM mistakes" | Content → **Ideas** |
| "Rough day, struggled to focus but shipped two posts" | Journal |

Existing contacts are matched by name, so follow-ups advance the same person
through the funnel instead of creating duplicates.

## XP / rank

Every action logs an event worth XP: DM +5, reply +10, call +25, closed +100,
content idea +5, shipped +20, journal +5. XP drives your rank (Recruit →
Prospector → Closer → Hunter → Operator → Elite) and your prospecting **streak**
(consecutive days with at least one outreach action). Tune the daily DM target in
[`lib/config.ts`](lib/config.ts).

## Notes / troubleshooting

- **"Missing SUPABASE_URL…"** on boot → `.env.local` isn't filled in.
- Webhook silent → check the Vercel function logs; re-run `register-webhook.mjs`
  if the deployment URL changed. `getWebhookInfo` on the Telegram API shows the
  last error.
- All data lives in your Supabase project; the schema is re-runnable and the
  `events` table is the append-only source of truth for analytics.
