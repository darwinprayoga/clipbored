import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE, primaryLanguage } from "@/lib/landing-lang";

/**
 * Landing page language. English (/about) is the default. A first-time visitor
 * whose device is set to Indonesian is sent to /id. Once someone picks a
 * language with the EN / ID switch, the "landingLang" cookie records it and
 * this never moves them again.
 *
 * Only /about is redirected: an explicit /id link always shows Indonesian.
 */
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();

  // The EN / ID switch links here with ?lang=: remember the choice, show that page.
  const picked = url.searchParams.get("lang");
  if (picked === "en" || picked === "id") {
    url.pathname = picked === "id" ? "/id" : "/about";
    url.searchParams.delete("lang");
    const response = NextResponse.redirect(url, 307);
    response.cookies.set(LANG_COOKIE, picked, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return response;
  }

  if (url.pathname !== "/about" || request.cookies.get(LANG_COOKIE)) return NextResponse.next();
  // "in" is the old code some Android devices still send for Indonesian
  const lang = primaryLanguage(request.headers.get("accept-language"));
  if (lang !== "id" && lang !== "in") return NextResponse.next();

  url.pathname = "/id";
  const response = NextResponse.redirect(url, 307);
  // Search engines and shared caches must not treat this as the page's one true answer
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

export const config = { matcher: ["/about", "/id"] };
