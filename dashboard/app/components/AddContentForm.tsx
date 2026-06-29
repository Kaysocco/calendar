"use client";

import { useRef } from "react";
import { addContentAction } from "@/lib/actions";

// Capture a content idea (lands in the "Idea" column).
export default function AddContentForm() {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={formRef}
      action={async (fd) => {
        await addContentAction(fd);
        formRef.current?.reset();
      }}
      className="panel p-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:flex-wrap"
    >
      <label className="flex-1 min-w-[180px]">
        <span className="text-xs text-muted">Idea</span>
        <input name="title" required placeholder="Video / post idea…" className="input mt-1" />
      </label>
      <label className="min-w-[120px]">
        <span className="text-xs text-muted">Platform</span>
        <select name="platform" className="select mt-1" defaultValue="x">
          <option value="x">X</option>
          <option value="instagram">Instagram</option>
          <option value="youtube">YouTube</option>
          <option value="tiktok">TikTok</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="min-w-[120px]">
        <span className="text-xs text-muted">Format</span>
        <select name="format" className="select mt-1" defaultValue="short">
          <option value="short">Short</option>
          <option value="long">Long</option>
          <option value="thread">Thread</option>
          <option value="other">Other</option>
        </select>
      </label>
      <button type="submit" className="btn btn-accent h-[37px]">
        + Add idea
      </button>
    </form>
  );
}
