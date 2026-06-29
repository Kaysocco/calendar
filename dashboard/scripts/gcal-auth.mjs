// One-time helper to mint a Google Calendar refresh token for this dashboard.
//
//   cd dashboard && node scripts/gcal-auth.mjs
//
// Reads GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET from your environment or from
// dashboard/.env.local, opens the consent URL, captures the redirect on a local
// loopback port, and prints the refresh token to paste into .env.local.
//
// Prereqs: the OAuth client must be type "Desktop app" (or have
// http://localhost:<port> registered as a redirect URI) and the calendar.events
// scope must be allowed on your consent screen.

import http from "node:http";
import { readFileSync } from "node:fs";
import { google } from "googleapis";

const PORT = 5179;
const REDIRECT = `http://localhost:${PORT}`;
const SCOPES = ["https://www.googleapis.com/auth/calendar.events"];

// Minimal .env.local loader (only fills vars that aren't already set).
function loadEnvLocal() {
  try {
    const raw = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      const key = m[1];
      let val = m[2].replace(/\s+#.*$/, "").trim(); // strip trailing comments
      if (!process.env[key] && val) process.env[key] = val;
    }
  } catch {
    /* no .env.local — rely on the environment */
  }
}

loadEnvLocal();

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error(
    "Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET. Set them in .env.local first."
  );
  process.exit(1);
}

const oauth2 = new google.auth.OAuth2(clientId, clientSecret, REDIRECT);
const authUrl = oauth2.generateAuthUrl({
  access_type: "offline",
  prompt: "consent", // force a refresh_token even on re-auth
  scope: SCOPES,
});

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, REDIRECT);
    const code = url.searchParams.get("code");
    if (!code) {
      res.writeHead(400).end("No code in callback.");
      return;
    }
    const { tokens } = await oauth2.getToken(code);
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h2>Done — you can close this tab and return to the terminal.</h2>");
    console.log("\n✅ Refresh token (paste into .env.local as GOOGLE_REFRESH_TOKEN):\n");
    console.log(tokens.refresh_token || "(none returned — revoke access and retry with prompt=consent)");
    console.log();
    server.close();
    process.exit(0);
  } catch (err) {
    res.writeHead(500).end("Token exchange failed: " + err);
    console.error(err);
    server.close();
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log("\nOpen this URL in your browser, authorize, and come back:\n");
  console.log(authUrl + "\n");
});
