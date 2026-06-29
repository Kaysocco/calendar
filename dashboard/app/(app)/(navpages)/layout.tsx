import Nav from "@/app/components/Nav";

export default function NavLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto w-full px-4 py-6 flex-1">{children}</main>
    </>
  );
}
