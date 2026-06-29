import "server-only";

const API = (method: string) =>
  `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`;

export async function sendMessage(chatId: number | string, text: string): Promise<void> {
  await fetch(API("sendMessage"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

// Resolve a Telegram file_id to a downloadable URL.
async function getFileUrl(fileId: string): Promise<string> {
  const res = await fetch(API("getFile") + `?file_id=${encodeURIComponent(fileId)}`);
  const json = await res.json();
  if (!json.ok) throw new Error(`getFile failed: ${JSON.stringify(json)}`);
  return `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${json.result.file_path}`;
}

// Download a Telegram file (voice note, audio, photo) as bytes.
export async function downloadFile(fileId: string): Promise<Uint8Array> {
  const url = await getFileUrl(fileId);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`file download failed: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}
