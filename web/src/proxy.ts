import { NextResponse, type NextRequest } from "next/server";

/** Pictures, film and the 3D shirt stay on the phone for a day, so the next page does not fetch them again. */
const KEEP = /^\/(images|videos)\//;

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  if (KEEP.test(request.nextUrl.pathname)) response.headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  // Only www.guildstore.online belongs in search, not a preview of the dev branch.
  if (process.env.VERCEL_ENV !== "production") response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: ["/((?!_next/static/).*)"] };
