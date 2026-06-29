"use client";

import { STAGES } from "@/lib/types";

export interface IdleContact {
  id: string;
  name: string;
  stage: string;
  idleDays: number;
  next_action: string;
}

export default function FollowUpReminders({ contacts }: { contacts: IdleContact[] }) {
  if (contacts.length === 0) return null;

  return (
    <div className="panel p-4 flex flex-col gap-2 border-warn/40">
      <div className="flex items-center gap-2">
        <span className="text-warn text-sm">⚡</span>
        <h3 className="text-[10px] uppercase tracking-widest text-warn font-semibold">
          Follow-up needed ({contacts.length})
        </h3>
      </div>
      <div className="flex flex-col gap-1.5">
        {contacts.map((c) => {
          const stageLabel = STAGES.find((s) => s.key === c.stage)?.label ?? c.stage;
          return (
            <div key={c.id} className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium truncate">{c.name}</span>
                <span className="chip shrink-0">{stageLabel}</span>
                {c.next_action && (
                  <span className="text-muted truncate hidden sm:inline">{c.next_action}</span>
                )}
              </div>
              <span className="text-warn shrink-0 font-semibold">{c.idleDays}d idle</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
