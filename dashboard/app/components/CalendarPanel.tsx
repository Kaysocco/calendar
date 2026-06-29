"use client";

import { useRef } from "react";
import type { CalEvent } from "@/lib/gcal";
import {
  createCalendarEventAction,
  deleteCalendarEventAction,
} from "@/lib/actions";

const DURATIONS = [15, 30, 45, 60, 90, 120];

// ISO datetime → "HH:MM" on the local clock.
function hhmm(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

function EventRow({ ev }: { ev: CalEvent }) {
  const label = ev.allDay ? "All day" : `${hhmm(ev.start)}–${hhmm(ev.end)}`;
  return (
    <div className="flex items-start gap-3 group">
      <div className="w-1 self-stretch rounded-full bg-accent/60 shrink-0" />
      <div className="flex-1 flex items-center gap-2">
        <span className="stat text-xs text-muted w-24 shrink-0">{label}</span>
        <span className="text-sm flex-1">{ev.title}</span>
        <form action={deleteCalendarEventAction}>
          <input type="hidden" name="id" value={ev.id} />
          <button
            type="submit"
            className="text-muted hover:text-danger text-xs px-1 opacity-0 group-hover:opacity-100"
            title="Delete from calendar"
          >
            ✕
          </button>
        </form>
      </div>
    </div>
  );
}

// Today's Google Calendar agenda + an inline "book" form. Two-way: events are
// read live and new bookings write straight into the real calendar. Sits below
// the local Day Planner (task time-blocks) — they're complementary.
export default function CalendarPanel({
  events,
  available,
}: {
  events: CalEvent[];
  available: boolean;
}) {
  const addRef = useRef<HTMLFormElement>(null);

  if (!available) {
    return (
      <div className="panel p-5 flex flex-col gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Today&apos;s calendar
        </h3>
        <p className="text-xs text-muted">
          Google Calendar isn&apos;t connected. Add{" "}
          <span className="text-accent">GOOGLE_CLIENT_ID</span>,{" "}
          <span className="text-accent">GOOGLE_CLIENT_SECRET</span> and a{" "}
          <span className="text-accent">GOOGLE_REFRESH_TOKEN</span> to{" "}
          <span className="text-text">.env.local</span> (see SETUP) to see and book
          events here.
        </p>
      </div>
    );
  }

  return (
    <div className="panel p-5 flex flex-col gap-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
        Today&apos;s calendar
      </h3>

      {events.length === 0 ? (
        <p className="text-xs text-muted">Nothing on the calendar today.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((ev) => (
            <EventRow key={ev.id} ev={ev} />
          ))}
        </div>
      )}

      {/* Book a new event */}
      <form
        ref={addRef}
        action={async (fd) => {
          await createCalendarEventAction(fd);
          addRef.current?.reset();
        }}
        className="flex items-end gap-2 flex-wrap border-t border-border pt-3"
      >
        <label className="flex-1 min-w-[120px]">
          <span className="text-xs text-muted">Event</span>
          <input name="title" required placeholder="Call with…" className="input mt-1" />
        </label>
        <label>
          <span className="text-xs text-muted">Start</span>
          <input type="time" name="start" defaultValue="10:00" className="input mt-1 w-auto" />
        </label>
        <label>
          <span className="text-xs text-muted">Mins</span>
          <select name="duration" defaultValue={30} className="select mt-1 w-auto">
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-accent h-[37px]">
          + Book
        </button>
      </form>
    </div>
  );
}
