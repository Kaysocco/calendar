"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/auth";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/crm", label: "CRM" },
  { href: "/content", label: "Content" },
  { href: "/finance", label: "Finance" },
  { href: "/rank", label: "Rank" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <header className="border-b border-border sticky top-0 z-20 bg-bg/85 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-1">
        <Link href="/" className="text-accent font-bold tracking-tight mr-3 shrink-0">
          ◆ OS
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {LINKS.map((l) => {
            const active =
              l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "bg-accent/15 text-accent"
                    : "text-muted hover:text-text"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <form action={logoutAction} className="ml-auto shrink-0">
          <button className="text-muted hover:text-text text-xs px-2 py-1">
            Lock
          </button>
        </form>
      </div>
    </header>
  );
}
