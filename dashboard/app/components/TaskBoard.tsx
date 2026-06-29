"use client";

import { useRef } from "react";
import { Priority, Task } from "@/lib/types";
import {
  addTaskAction,
  toggleTaskAction,
  setTaskPriorityAction,
  deleteTaskAction,
} from "@/lib/actions";

const LEVELS: { p: Priority; label: string; color: string }[] = [
  { p: 1, label: "Critical", color: "text-danger" },
  { p: 2, label: "High", color: "text-warn" },
  { p: 3, label: "Medium", color: "text-text" },
  { p: 4, label: "Low", color: "text-muted" },
];

function TaskRow({ task }: { task: Task }) {
  return (
    <div className="flex items-center gap-2 group">
      {/* toggle */}
      <form action={toggleTaskAction}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="done" value={(!task.done).toString()} />
        <button
          type="submit"
          className={`h-4 w-4 rounded border flex items-center justify-center text-[10px] ${
            task.done
              ? "bg-accent border-accent text-[#04130a]"
              : "border-border hover:border-accent-dim"
          }`}
          title={task.done ? "Mark not done" : "Mark done"}
        >
          {task.done ? "✓" : ""}
        </button>
      </form>

      <span className={`text-sm flex-1 ${task.done ? "line-through text-muted" : ""}`}>
        {task.title}
      </span>

      {/* shift priority up (toward Critical) */}
      <form action={setTaskPriorityAction}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="priority" value={Math.max(1, task.priority - 1)} />
        <button
          type="submit"
          disabled={task.priority === 1}
          className="text-muted hover:text-text text-xs px-1 disabled:opacity-30"
          title="Raise priority"
        >
          ▲
        </button>
      </form>
      {/* shift priority down (toward Low) */}
      <form action={setTaskPriorityAction}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="priority" value={Math.min(4, task.priority + 1)} />
        <button
          type="submit"
          disabled={task.priority === 4}
          className="text-muted hover:text-text text-xs px-1 disabled:opacity-30"
          title="Lower priority"
        >
          ▼
        </button>
      </form>

      <form action={deleteTaskAction}>
        <input type="hidden" name="id" value={task.id} />
        <button
          type="submit"
          className="text-muted hover:text-danger text-xs px-1 opacity-0 group-hover:opacity-100"
          title="Delete"
        >
          ✕
        </button>
      </form>
    </div>
  );
}

// Prioritized to-do as a ranked list: Critical on top, Low at the bottom.
// Use ▲/▼ on a task to shift it between levels.
export default function TaskBoard({ tasks }: { tasks: Task[] }) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="panel p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Tasks — by priority
        </h3>
        <form
          ref={formRef}
          action={async (fd) => {
            await addTaskAction(fd);
            formRef.current?.reset();
          }}
          className="flex items-end gap-2"
        >
          <input
            name="title"
            required
            placeholder="New task…"
            className="input"
          />
          <select name="priority" defaultValue="3" className="select w-auto">
            <option value="1">Critical</option>
            <option value="2">High</option>
            <option value="3">Medium</option>
            <option value="4">Low</option>
          </select>
          <button type="submit" className="btn btn-accent h-[37px]">
            + Add
          </button>
        </form>
      </div>

      {tasks.length === 0 ? (
        <p className="text-xs text-muted">No tasks yet. Add your first above.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {LEVELS.map(({ p, label, color }) => {
            const rows = tasks.filter((t) => t.priority === p);
            if (rows.length === 0) return null;
            return (
              <div key={p} className="flex flex-col gap-2">
                <div className={`text-xs font-semibold uppercase tracking-wide ${color}`}>
                  {label}
                </div>
                {rows.map((t) => (
                  <TaskRow key={t.id} task={t} />
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
