import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js 16 renamed Middleware -> Proxy. This is the app's password gate:
// every request that isn't the login page or the Telegram webhook must carry a
// valid session cookie, otherwise we redirect to /login.
//
// Note: this is a single-user personal app. The real data boundary is that the
// Supabase service-role key only ever runs server-side; this cookie check just
// keeps the UI private. The webhook is excluded here and protected by its own
// secret-path token instead (see the webhook route).
export function proxy(request: NextRequest) {
  const token = process.env.AUTH_TOKEN;
  const session = request.cookies.get("os_session")?.value;

  if (!token || session === token) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // Run on everything except Next internals, static assets, the login page,
  // and the Telegram webhook API.
  matcher: ["/((?!login|api/telegram|_next/static|_next/image|favicon.ico).*)"],
};
