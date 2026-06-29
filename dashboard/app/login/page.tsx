import { loginAction } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <form
        action={loginAction}
        className="panel w-full max-w-sm p-7 flex flex-col gap-4"
      >
        <div>
          <div className="text-accent text-2xl font-bold tracking-tight">
            ◆ OPERATOR OS
          </div>
          <p className="text-muted text-sm mt-1">Enter your password to continue.</p>
        </div>
        <input
          type="password"
          name="password"
          placeholder="Password"
          autoFocus
          className="input"
        />
        {error ? (
          <p className="text-danger text-xs">Wrong password. Try again.</p>
        ) : null}
        <button type="submit" className="btn btn-accent">
          Unlock
        </button>
      </form>
    </main>
  );
}
