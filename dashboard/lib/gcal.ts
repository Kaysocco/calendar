import "server-only";
import { google } from "googleapis";
import { isoDay } from "./season";

// Google Calendar — two-way, single-user. We authenticate with a long-lived
// refresh token stored in env (no per-user OAuth UI, no callback route): the
// server mints short-lived access tokens from it on each request. Reads degrade
// gracefully when the creds are absent (mirrors getFinanceLogs), so the rest of
// the dashboard renders even before the calendar is connected.
//
// One-time setup (see .env.local.example): create an OAuth "Desktop" client in
// Google Cloud with the calendar.events scope, then obtain a refresh token via
// `node scripts/gcal-auth.mjs` (or the OAuth Playground) and paste it below.

export interface CalEvent {
  id: string;
  title: string;
  start: string; // ISO timestamp, or YYYY-MM-DD for all-day
  end: string;
  allDay: boolean;
}

const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || "primary";

// Build an authenticated Calendar client, or null if creds are missing.
function gcalClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) return null;

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: "v3", auth });
}

// Local-day bounds as ISO strings, used to window the events query.
function dayBounds(day: string): { min: string; max: string } {
  const start = new Date(`${day}T00:00:00`);
  const end = new Date(`${day}T23:59:59`);
  return { min: start.toISOString(), max: end.toISOString() };
}

// Today's events (chronological). Returns { available:false } when not connected
// or if the API call fails, so a calendar outage never breaks the home page.
export async function getCalendarEvents(
  day = isoDay(new Date())
): Promise<{ available: boolean; events: CalEvent[] }> {
  const cal = gcalClient();
  if (!cal) return { available: false, events: [] };

  try {
    const { min, max } = dayBounds(day);
    const res = await cal.events.list({
      calendarId: CALENDAR_ID,
      timeMin: min,
      timeMax: max,
      singleEvents: true,
      orderBy: "startTime",
      maxResults: 50,
    });
    const events: CalEvent[] = (res.data.items ?? []).map((e) => {
      const allDay = !!e.start?.date;
      return {
        id: e.id ?? "",
        title: e.summary ?? "(no title)",
        start: e.start?.dateTime ?? e.start?.date ?? "",
        end: e.end?.dateTime ?? e.end?.date ?? "",
        allDay,
      };
    });
    return { available: true, events };
  } catch (err) {
    console.error("getCalendarEvents failed:", err);
    return { available: false, events: [] };
  }
}

// Book an event. startISO is a full timestamp; duration is in minutes.
export async function createCalendarEvent(input: {
  title: string;
  startISO: string;
  durationMin: number;
}): Promise<void> {
  const cal = gcalClient();
  if (!cal) throw new Error("Google Calendar is not connected.");

  const start = new Date(input.startISO);
  const end = new Date(start.getTime() + input.durationMin * 60_000);
  await cal.events.insert({
    calendarId: CALENDAR_ID,
    requestBody: {
      summary: input.title,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
    },
  });
}

// Remove a booking from the dashboard.
export async function deleteCalendarEvent(id: string): Promise<void> {
  const cal = gcalClient();
  if (!cal) throw new Error("Google Calendar is not connected.");
  await cal.events.delete({ calendarId: CALENDAR_ID, eventId: id });
}
