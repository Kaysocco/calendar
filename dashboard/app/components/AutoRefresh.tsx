"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Silently calls router.refresh() on an interval so the home page stays live
// without a manual reload. 60 s is frequent enough to feel current while not
// hammering Supabase (all reads are server-side, not client fetches).
export default function AutoRefresh({ intervalMs = 60_000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
