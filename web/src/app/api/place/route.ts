/**
 * The visitor's own rough town, as Vercel guesses it from the connection. Asked
 * for only after they say yes (lib/visits.ts). The address itself is never passed on.
 */
export function GET(request: Request) {
  const read = (name: string) => {
    try {
      return decodeURIComponent(request.headers.get(`x-vercel-ip-${name}`) ?? "");
    } catch {
      return "";
    }
  };
  return Response.json(
    { city: read("city"), region: read("country-region"), country: read("country") },
    { headers: { "Cache-Control": "no-store" } },
  );
}
