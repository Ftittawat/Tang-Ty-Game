import { NextResponse, type NextRequest } from "next/server";
import { sessionFromHeaders } from "@/lib/auth";

/** The games themselves: open to anyone, no sign-in. */
const PUBLIC_PREFIXES = ["/bingo", "/draw", "/score", "/api/score"];
const isPublic = (path: string) => path === "/" || PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Games are public; everything else (the back office) needs a signed-in Google account,
 * and the pages / actions there check for the owner on their own.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();
  if (await sessionFromHeaders(request.headers)) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL("/login", request.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Public: login page, Better Auth's own endpoints (/api/auth/*), static assets and icons.
  matcher: ["/((?!login|api/auth|_next/static|_next/image|.*\\.(?:ico|png|svg|webmanifest)$).*)"],
};
