import { NextResponse, type NextRequest } from "next/server";
import { LAUNCH_AT } from "@/lib/launch";

/** LAUNCH_AT_TEST is only for rehearsing the switch on a local build. */
const opensAt = Date.parse((!process.env.VERCEL && process.env.LAUNCH_AT_TEST) || LAUNCH_AT);

/** Already public before the launch, or needed by the Coming Soon page. */
const OPEN = /^\/(golden-ticket$|_vercel\/|favicon\.ico$|robots\.txt$|manifest\.webmanifest$|images\/(brand|mascot|golden-ticket)\/)/;
const FILE = /\.[a-z0-9]+$/i;

/** Pictures, film and the 3D shirt stay on the phone for a day, so the next page does not fetch them again. */
const KEEP = /^\/(images|videos)\//;
const pass = (pathname: string) => {
  const response = NextResponse.next();
  if (KEEP.test(pathname)) response.headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  return response;
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // A date that cannot be read keeps the site closed.
  if (process.env.VERCEL_ENV !== "production" || Date.now() >= opensAt) {
    const response = pathname === "/coming-soon" ? NextResponse.redirect(new URL("/", request.url)) : pass(pathname);
    // Only www.guildstore.online belongs in search, not a preview on Vercel or Render.
    if (process.env.VERCEL_ENV !== "production") response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  if (OPEN.test(pathname)) return pass(pathname);

  const headers = { "Cache-Control": "no-store" };
  // Not "404": search engines should come back, not forget the address.
  if (FILE.test(pathname) || pathname.startsWith("/_next/image")) {
    return new NextResponse("Not open yet", { status: 503, headers: { ...headers, "Retry-After": "3600" } });
  }
  return NextResponse.rewrite(new URL("/coming-soon", request.url), { headers });
}

export const config = { matcher: ["/((?!_next/static/).*)"] };
