/**
 * Counts visits for the founder's own dashboard. The other half is backend/store/visits.py.
 *
 * Until someone answers, the visit's number lives only in this open page: nothing is
 * kept on the device. "Yes" keeps a random number here, so visits join up. "No" stops
 * everything and deletes what was recorded. The privacy page promises this.
 *
 * It must never slow down or break a page: nothing waits for it, and nothing it does can throw.
 */
const API = `${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api"}/visits/`;
const KEY = "guild_visits";
const CHANGED = "guild:visits";
const NEW_VISIT_AFTER = 30 * 60_000;
const STILL_HERE_EVERY = 45_000;
const GONE_QUIET_AFTER = 5 * 60_000;

/** Keep in step with VisitEvent.NAMES in backend/store/models.py. */
export type VisitEventName =
  | "page" | "size" | "pay" | "pay_closed" | "paid"
  | "film" | "film_end" | "film_skip" | "film_fail"
  | "cover" | "cover_leave" | "cover_stay";
export type Answer = "yes" | "no" | null;
interface Kept { visitor: string; visit: string; seen: number }

let open: { visit: string; seen: number } | null = null; // this page only
let landed = true; // still the visit this page was opened for
let queue: object[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let sending: Promise<unknown> = Promise.resolve();
let moved = 0;
let started = false;

const quietly = <T,>(run: () => T): T | undefined => {
  try {
    return run();
  } catch {
    return undefined; // private mode, blocked storage, an old browser
  }
};

function kept(): Kept | "no" | null {
  const saved = quietly(() => localStorage.getItem(KEY));
  if (saved === "no") return "no";
  const yes = saved ? quietly(() => JSON.parse(saved) as Kept) : null;
  if (yes?.visitor && yes.visit) return yes;
  // A browser set to refuse tracking everywhere has already answered.
  return (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ? "no" : null;
}

export function answer(): Answer {
  const now = kept();
  return now === "no" ? "no" : now ? "yes" : null;
}

export function onAnswer(run: () => void) {
  window.addEventListener(CHANGED, run);
  window.addEventListener("storage", run); // answered in another tab
  return () => {
    window.removeEventListener(CHANGED, run);
    window.removeEventListener("storage", run);
  };
}

const keep = (value: Kept | "no") => quietly(() => localStorage.setItem(KEY, value === "no" ? "no" : JSON.stringify(value)));

/** A booking's address holds its secret, so it is cut off before anything is sent. */
const here = () => (location.pathname.startsWith("/booking/") ? "/booking" : location.pathname);

const label = (text: string | null) => text?.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[^a-z0-9]+/, "").slice(0, 40) || undefined;

/** Read once, before the address changes. */
const from = typeof window === "undefined" ? {} : quietly(() => {
  const query = new URLSearchParams(location.search);
  const host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : "";
  return {
    source: label(query.get("utm_source")),
    campaign: label(query.get("utm_campaign")),
    referrer: host !== location.hostname && /^[a-z0-9][a-z0-9._-]{0,99}$/.test(host) ? host : undefined,
  };
});

function post(body: object) {
  sending = fetch(API, { method: "POST", body: JSON.stringify(body), keepalive: true, credentials: "omit", headers: { "Content-Type": "text/plain" } }).catch(() => {});
}

/** The visit this belongs to. A new one starts after half an hour of nothing. */
function current(saved: Kept | null): { visit: string; fresh: boolean } {
  const now = Date.now();
  const last = saved ?? open;
  const fresh = !last || now - last.seen > NEW_VISIT_AFTER;
  const visit = fresh ? crypto.randomUUID() : last.visit;
  if (fresh && open) landed = false;
  open = { visit, seen: now };
  if (saved) keep({ ...saved, visit, seen: now });
  return { visit, fresh };
}

function send(more: object = {}) {
  clearTimeout(timer);
  timer = undefined;
  const saved = kept();
  if (saved === "no") return void (queue = []);
  const { visit, fresh } = current(saved);
  const events = queue.splice(0, 20);
  post({ visit, visitor: saved?.visitor, from: landed ? from : undefined, events, ...more });
  if (fresh && saved) locate();
}

async function locate() {
  const place = await fetch("/api/place", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
  quietly(() => place && answer() === "yes" && send({ place }));
}

/** Say that something happened. `booking` joins this visitor to the booking they just made, only after a yes. */
export function track(name: VisitEventName, { size, booking }: { size?: string; booking?: string } = {}) {
  quietly(() => {
    const saved = kept();
    if (saved === "no" || navigator.webdriver) return;
    const last = saved ?? open;
    // Back after a long break without opening a page: the new visit starts on this one.
    if (open && last && Date.now() - last.seen > NEW_VISIT_AFTER && name !== "page") queue.push({ name: "page", path: here() });
    queue.push({ name, path: here(), size });
    if (booking && saved) return send({ booking });
    timer ??= setTimeout(() => quietly(send), 800);
  });
}

export function say(yes: boolean) {
  quietly(() => {
    const saved = kept();
    if (yes) {
      const { visit } = current(saved === "no" ? null : saved);
      keep({ visitor: saved && saved !== "no" ? saved.visitor : crypto.randomUUID(), visit, seen: Date.now() });
      // After a no, this page has not been counted yet.
      if (saved === "no") queue.push({ name: "page", path: here() });
      send();
      locate();
    } else {
      const mine = saved && saved !== "no" ? saved : null;
      const visit = mine?.visit ?? open?.visit;
      queue = [];
      clearTimeout(timer);
      timer = undefined;
      keep("no");
      open = null;
      // After anything still on its way, so it cannot come back.
      if (visit) sending.finally(() => post({ visit, visitor: mine?.visitor, forget: true }));
    }
    window.dispatchEvent(new Event(CHANGED));
  });
}

/** Once per page load: who is on the site now, and nothing lost when the page closes. */
export function start() {
  if (started || navigator.webdriver) return;
  started = true;
  moved = Date.now();
  for (const kind of ["pointerdown", "keydown", "scroll"]) addEventListener(kind, () => { moved = Date.now(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden && queue.length) quietly(send); });
  setInterval(() => {
    if (!document.hidden && open && Date.now() - moved < GONE_QUIET_AFTER) quietly(send);
  }, STILL_HERE_EVERY);
}
