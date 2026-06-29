// Home page owns its own full-screen layout (sidebar + main).
// Nav pages (CRM, Content, Finance, Rank) use the (navpages) sub-group layout.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
