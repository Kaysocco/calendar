// Registers your Telegram bot's webhook with the secret token.
//
// Usage (after deploying, e.g. to Vercel):
//   TELEGRAM_BOT_TOKEN=... TELEGRAM_WEBHOOK_SECRET=... \
//   node scripts/register-webhook.mjs https://your-app.vercel.app
//
// It also prints your chat id helper note. Re-run anytime the URL changes.

const url = process.argv[2];
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

if (!url || !token || !secret) {
  console.error(
    "Need: node scripts/register-webhook.mjs <https-base-url>\n" +
      "and env TELEGRAM_BOT_TOKEN + TELEGRAM_WEBHOOK_SECRET set."
  );
  process.exit(1);
}

const webhookUrl = `${url.replace(/\/$/, "")}/api/telegram/webhook`;

const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message", "edited_message"],
  }),
});

const json = await res.json();
console.log(JSON.stringify(json, null, 2));
if (json.ok) {
  console.log(`\n✅ Webhook set to ${webhookUrl}`);
  console.log(
    "\nTo find your chat id: message your bot, then open\n" +
      `https://api.telegram.org/bot${token}/getUpdates\n` +
      "and read result[].message.chat.id — put it in TELEGRAM_ALLOWED_CHAT_ID."
  );
} else {
  console.error("\n❌ setWebhook failed — check the token and URL.");
  process.exit(1);
}
