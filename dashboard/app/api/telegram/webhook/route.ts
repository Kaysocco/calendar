import { NextRequest, NextResponse } from "next/server";
import { downloadFile, sendMessage } from "@/lib/telegram";
import { transcribe, classify } from "@/lib/classify";
import { applyClassification } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Telegram webhook: voice/text note -> (Whisper) -> Claude classify -> Supabase.
//
// Security: Telegram is configured (in SETUP.md) to send a secret token header
// with every call; we reject anything without the matching TELEGRAM_WEBHOOK_SECRET.
// Optionally, only a single allowed chat id is honored.
export async function POST(req: NextRequest) {
  // 1) Verify the request really came from our Telegram webhook.
  const secret = req.headers.get("x-telegram-bot-api-secret-token");
  if (
    process.env.TELEGRAM_WEBHOOK_SECRET &&
    secret !== process.env.TELEGRAM_WEBHOOK_SECRET
  ) {
    return new NextResponse("forbidden", { status: 401 });
  }

  let update: Record<string, unknown>;
  try {
    update = await req.json();
  } catch {
    return NextResponse.json({ ok: true }); // ignore malformed
  }

  const message = (update.message ?? update.edited_message) as
    | Record<string, unknown>
    | undefined;
  if (!message) return NextResponse.json({ ok: true });

  const chat = message.chat as { id: number } | undefined;
  const chatId = chat?.id;
  if (chatId == null) return NextResponse.json({ ok: true });

  // 2) Optional allow-list: ignore messages from anyone but you.
  const allowed = process.env.TELEGRAM_ALLOWED_CHAT_ID;
  if (allowed && String(chatId) !== allowed) {
    return NextResponse.json({ ok: true });
  }

  try {
    // 3) Get the text — either typed or transcribed from a voice/audio note.
    let text = "";
    const voice = message.voice as { file_id: string } | undefined;
    const audio = message.audio as { file_id: string } | undefined;

    if (typeof message.text === "string" && message.text.trim()) {
      text = message.text.trim();
    } else if (voice || audio) {
      const fileId = (voice ?? audio)!.file_id;
      const bytes = await downloadFile(fileId);
      text = await transcribe(bytes);
    } else {
      await sendMessage(chatId, "Send me text or a voice note to log it.");
      return NextResponse.json({ ok: true });
    }

    if (!text) {
      await sendMessage(chatId, "Couldn't read that — try again?");
      return NextResponse.json({ ok: true });
    }

    // 4) Classify + write.
    const classification = await classify(text);
    const result = await applyClassification(classification);

    await sendMessage(chatId, `✅ ${result}\n\n“${text}”`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[telegram webhook]", err);
    // Reply so you know it failed, but still 200 so Telegram doesn't hammer retries.
    try {
      await sendMessage(chatId, "⚠️ Something broke logging that. Check the server logs.");
    } catch {}
    return NextResponse.json({ ok: true });
  }
}

// Handy for a quick browser/health check.
export async function GET() {
  return NextResponse.json({ ok: true, service: "telegram-webhook" });
}
