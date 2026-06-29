"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "os_session";

// Login flow:
//   - User types the password from APP_PASSWORD.
//   - If it matches, we set an opaque cookie holding AUTH_TOKEN (a separate
//     random secret). proxy.ts only ever compares the cookie to AUTH_TOKEN, so
//     the password itself never lives in the cookie.
export async function loginAction(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.APP_PASSWORD;
  const token = process.env.AUTH_TOKEN;

  if (!expected || !token) {
    throw new Error("APP_PASSWORD / AUTH_TOKEN not set — see SETUP.md");
  }
  if (password !== expected) {
    redirect("/login?error=1");
  }

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60, // 60 days
  });
  redirect("/");
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(COOKIE);
  redirect("/login");
}
