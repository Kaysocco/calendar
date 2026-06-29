import "server-only";
import Groq from "groq-sdk";
import OpenAI from "openai";
import { Classification } from "./data";
import { Stage } from "./types";

// ----- Transcription (Groq Whisper) -----
export async function transcribe(audio: Uint8Array, filename = "voice.ogg"): Promise<string> {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const file = new File([audio as BlobPart], filename, { type: "audio/ogg" });
  const res = await groq.audio.transcriptions.create({
    file,
    model: "whisper-large-v3",
  });
  return res.text.trim();
}

// ----- Classification (OpenAI) -----
const SYSTEM = `You triage short voice notes from a solo founder into one of three buckets and extract structured fields. Always call the log_entry function.

Buckets:
- "crm": anything about a prospect, lead, client, sales conversation, or outreach. Extract the person's name/handle, the platform if mentioned (instagram, x, linkedin, email, other), and the stage that the note describes:
    - "dm_sent": they sent/are sending an outreach loom (or DM/message) — first-touch outreach
    - "replied": the prospect responded
    - "call_booked": a call/meeting was scheduled
    - "closed_won": deal signed / became a client
    - "closed_lost": prospect declined / went cold / lost
  Put any extra context in notes.
- "content": an idea for a post, video, thread, or piece of content. Give a concise title, plus platform and format if implied.
- "journal": a personal reflection, thought, feeling, or recap of the day that isn't about a specific prospect or a content idea. Put the full text in content and a one-line summary in summary.

Pick the single best bucket. Be decisive.`;

const TOOL: OpenAI.Chat.ChatCompletionTool = {
  type: "function",
  function: {
    name: "log_entry",
    description: "Record the classified voice note.",
    parameters: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["crm", "content", "journal"] },
        name: { type: "string", description: "CRM: prospect name/handle" },
        platform: { type: "string", description: "instagram | x | linkedin | email | other" },
        stage: {
          type: "string",
          enum: ["dm_sent", "replied", "call_booked", "closed_won", "closed_lost"],
          description: "CRM: stage the note describes",
        },
        notes: { type: "string", description: "CRM: extra context" },
        title: { type: "string", description: "Content: concise idea title" },
        format: { type: "string", description: "Content: short | long | thread | other" },
        content: { type: "string", description: "Journal: full text" },
        summary: { type: "string", description: "Journal: one-line summary" },
      },
      required: ["kind"],
    },
  },
};

export async function classify(text: string): Promise<Classification> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.CLASSIFIER_MODEL || "gpt-4o-mini";

  const msg = await openai.chat.completions.create({
    model,
    max_tokens: 500,
    tools: [TOOL],
    tool_choice: { type: "function", function: { name: "log_entry" } },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: text },
    ],
  });

  const toolCall = msg.choices[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.type !== "function") {
    return { kind: "journal", content: text, summary: text.slice(0, 80) };
  }

  let i: Record<string, string>;
  try {
    i = JSON.parse(toolCall.function.arguments);
  } catch {
    return { kind: "journal", content: text, summary: text.slice(0, 80) };
  }

  if (i.kind === "crm") {
    return {
      kind: "crm",
      name: i.name || "Unknown",
      platform: i.platform,
      stage: i.stage as Stage | undefined,
      notes: i.notes,
    };
  }
  if (i.kind === "content") {
    return {
      kind: "content",
      title: i.title || text.slice(0, 80),
      platform: i.platform,
      format: i.format,
    };
  }
  return { kind: "journal", content: i.content || text, summary: i.summary || "" };
}
