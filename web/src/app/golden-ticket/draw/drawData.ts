export type DrawEntry = { number: number; phone: string };
export type DrawData = { tickets: DrawEntry[]; winner: DrawEntry };

const URL = `${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api"}/golden-ticket/draw/`;
const GIVE_UP_AFTER = 100_000;
const RETRY_AFTER = 3_000;
export const CROWD_SIZE = 2400;

export const formatTicket = (number: number) => String(number).padStart(4, "0");
export const formatPhone = (phone: string) => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;

/** Uniform crypto draw from the real eligible list, never the visual crowd. */
export function pickFairWinner(tickets: DrawEntry[]): DrawEntry {
  if (tickets.length === 0) throw new Error("No eligible Golden Tickets");
  const range = 0x1_0000_0000;
  const limit = Math.floor(range / tickets.length) * tickets.length;
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value); while (value[0] >= limit);
  return tickets[value[0] % tickets.length];
}

/**
 * The wall is a crowd, not the list of eligible winners. Real customers recur
 * throughout it; unique code-generated pairs fill the spaces between them.
 * Only the server-supplied winner can ever finish a draw.
 */
export function makeCrowd({ tickets, winner }: DrawData): DrawEntry[] {
  const phones = new Set(tickets.map((entry) => entry.phone));
  const numbers = new Set(tickets.map((entry) => entry.number));
  const crowd: DrawEntry[] = [];

  const fake = (): DrawEntry => {
    let number = 0;
    let phone = "";
    do number = 1000 + Math.floor(Math.random() * 9000); while (numbers.has(number));
    do phone = `${6 + Math.floor(Math.random() * 4)}${Math.floor(Math.random() * 1e9).toString().padStart(9, "0")}`;
    while (phones.has(phone));
    numbers.add(number);
    phones.add(phone);
    return { number, phone };
  };

  for (let i = 0; i < CROWD_SIZE; i++) {
    const useReal = tickets.length > 0 && i % 4 === 0;
    crowd.push(useReal ? tickets[Math.floor(i / 4) % tickets.length] : fake());
  }
  // The winner is guaranteed to occur in the moving wall as well.
  if (!crowd.some((entry) => entry.number === winner.number)) crowd[1] = winner;
  return crowd;
}

/** Retry while the server wakes, but never invent a winner in the browser. */
export async function loadDraw(signal: AbortSignal): Promise<DrawData | null> {
  const deadline = Date.now() + GIVE_UP_AFTER;
  const attempt = new AbortController();
  const stop = () => attempt.abort();
  const timer = setTimeout(stop, GIVE_UP_AFTER);
  signal.addEventListener("abort", stop);
  try {
    while (!attempt.signal.aborted) {
      if (!navigator.onLine) return null;
      try {
        const response = await fetch(URL, {
          cache: "no-store",
          headers: { Accept: "application/json" },
          signal: attempt.signal,
        });
        if (response.ok) {
          const body = (await response.json()) as DrawData;
          if (
            Array.isArray(body.tickets) &&
            body.winner &&
            typeof body.winner.number === "number" &&
            typeof body.winner.phone === "string"
          ) return body;
        } else if (response.status < 500) {
          return null;
        }
      } catch {
        // The server is still starting, or the connection dropped.
      }
      if (Date.now() + RETRY_AFTER >= deadline) break;
      await new Promise((done) => setTimeout(done, RETRY_AFTER));
    }
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}
