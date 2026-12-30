const URL = `${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api"}/golden-ticket/`;
/** The free server sleeps when nobody visits and can need a minute to start. */
const GIVE_UP_AFTER = 100_000;
const RETRY_AFTER = 3_000;

export type TicketProblem = "invalid" | "not_listed" | "busy" | "offline" | "failed";
export type TicketResult = { number: number } | { problem: TicketProblem };

/** Same rule as the server: any usual way of writing an Indian mobile number. */
export function isIndianMobile(raw: string) {
  if (/\p{L}/u.test(raw)) return false;
  let digits = raw.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2).replace(/^0+/, "");
  return /^[6-9]\d{9}$/.test(digits);
}

/** Start the server while the customer is still opening their ticket. */
export function wakeServer() {
  fetch(URL, { cache: "no-store" }).catch(() => {});
}

/** Asking twice is harmless: a phone always gets the same number back. */
export async function getTicketNumber(phone: string, signal: AbortSignal): Promise<TicketResult> {
  const deadline = Date.now() + GIVE_UP_AFTER;
  // Plain timers: AbortSignal.any and .timeout are missing on older iPhones.
  const attempt = new AbortController();
  const stop = () => attempt.abort();
  const timer = setTimeout(stop, GIVE_UP_AFTER);
  signal.addEventListener("abort", stop);
  try {
    while (!attempt.signal.aborted) {
      if (!navigator.onLine) return { problem: "offline" };
      const answer = await ask(phone, attempt.signal);
      if (answer) return answer;
      if (Date.now() + RETRY_AFTER >= deadline) break;
      await new Promise((done) => setTimeout(done, RETRY_AFTER));
    }
    return { problem: navigator.onLine ? "failed" : "offline" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}

/** One try. Null means no real answer yet, so it is worth trying again. */
async function ask(phone: string, signal: AbortSignal): Promise<TicketResult | null> {
  try {
    const res = await fetch(URL, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ phone }),
      signal,
    });
    const body = (await res.json().catch(() => ({}))) as { ticket_number?: number; code?: string };
    if (res.ok && typeof body.ticket_number === "number") return { number: body.ticket_number };
    if (body.code === "invalid_phone") return { problem: "invalid" };
    if (body.code === "not_listed") return { problem: "not_listed" };
    if (res.status === 429) return { problem: "busy" };
    return res.status < 500 ? { problem: "failed" } : null;
  } catch {
    return null; // The server is still starting, or the connection dropped.
  }
}
