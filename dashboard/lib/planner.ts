// Pure day-planner helpers: time formatting + the auto-placement algorithm that
// fits tasks into the open gaps of the working day (priority order, earliest
// first). No DB access here.

export function minToHHMM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function hhmmToMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

// A 12h-ish friendly label, e.g. "8:00–9:00".
export function rangeLabel(start: number, duration: number): string {
  return `${minToHHMM(start)}–${minToHHMM(start + duration)}`;
}

export interface Interval {
  start: number;
  end: number;
}

export interface PlanItem {
  id: string; // task id
  durationMin: number;
}

export interface Placement {
  id: string;
  start: number;
  durationMin: number;
}

// Place each item into the earliest free gap that fits, starting at dayStart and
// never crossing dayEnd. Existing blocks are treated as occupied. Items that
// don't fit are skipped (returned placements only include what fit).
export function planPlacements(
  existing: Interval[],
  items: PlanItem[],
  dayStart: number,
  dayEnd: number
): Placement[] {
  const occupied: Interval[] = existing
    .map((b) => ({ start: b.start, end: b.end }))
    .sort((a, b) => a.start - b.start);
  const placements: Placement[] = [];

  for (const item of items) {
    const dur = item.durationMin;
    let cursor = dayStart;
    let placed = false;
    while (cursor + dur <= dayEnd) {
      const clash = occupied.find((o) => cursor < o.end && cursor + dur > o.start);
      if (clash) {
        cursor = clash.end; // jump past the conflicting block
        continue;
      }
      placements.push({ id: item.id, start: cursor, durationMin: dur });
      occupied.push({ start: cursor, end: cursor + dur });
      occupied.sort((a, b) => a.start - b.start);
      placed = true;
      break;
    }
    if (!placed) continue;
  }
  return placements;
}
