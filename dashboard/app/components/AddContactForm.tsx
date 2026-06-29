"use client";

import { useRef } from "react";
import { addContactAction } from "@/lib/actions";

// Quick-capture a new prospect (lands at "Loom Sent"). Resets after submit so you
// can fire off several in a row.
export default function AddContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={formRef}
      action={async (fd) => {
        await addContactAction(fd);
        formRef.current?.reset();
      }}
      className="panel p-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:flex-wrap"
    >
      <label className="flex-1 min-w-[160px]">
        <span className="text-xs text-muted">Name / handle</span>
        <input name="name" required placeholder="@prospect" className="input mt-1" />
      </label>
      <label className="min-w-[130px]">
        <span className="text-xs text-muted">Platform</span>
        <select name="platform" className="select mt-1" defaultValue="instagram">
          <option value="instagram">Instagram</option>
          <option value="x">X</option>
          <option value="linkedin">LinkedIn</option>
          <option value="email">Email</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="flex-1 min-w-[160px]">
        <span className="text-xs text-muted">Note (optional)</span>
        <input name="notes" placeholder="context…" className="input mt-1" />
      </label>
      <button type="submit" className="btn btn-accent h-[37px]">
        + Log Loom
      </button>
    </form>
  );
}
