const API = `${process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api"}/pre-bookings/`;
/** The free server sleeps when nobody visits and can need a minute to start. */
const GIVE_UP_AFTER = 100_000;
const RETRY_AFTER = 3_000;

export type Problem =
  | "size" | "name" | "phone" | "email" | "address" | "city" | "state" | "pincode"
  | "already_booked" | "sold_out" | "size_sold_out" | "all_held" | "payment" | "busy" | "offline" | "missing" | "failed";

/** Decided by the server from what Razorpay says, never by this browser. */
export type BookingState = "unpaid" | "sold_out" | "booked" | "balance_due" | "paid" | "cancelled" | "refund_due" | "refunded";
export interface Booking { state: BookingState; code: string; name: string; size: string; fee: number; balance: number; delivery: number }

export interface Checkout {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  description: string;
  /** Seconds until Razorpay closes its window. The shirt is only kept for a while. */
  timeout?: number;
  prefill: { name: string; email: string; contact: string };
}
/** `checkout` is null when there is nothing left to pay. */
export type Started = { token: string; checkout: Checkout | null };
export type Failed = { problem: Problem; token?: string };

const REFUSED: Record<string, Problem> = {
  invalid_size: "size", invalid_name: "name", invalid_phone: "phone", invalid_email: "email",
  invalid_address: "address", invalid_city: "city", invalid_state: "state", invalid_pincode: "pincode",
  already_booked: "already_booked", sold_out: "sold_out", size_sold_out: "size_sold_out", all_held: "all_held", payment_unavailable: "payment",
};

/**
 * The sizes that are gone, from the server. This also starts it while the
 * customer is still choosing. null = no answer, so keep selling: the server
 * checks again before it takes any money.
 */
export async function getSoldOut(): Promise<string[] | null> {
  try {
    const answer = await (await fetch(API, { cache: "no-store" })).json();
    return Array.isArray(answer?.sold_out_sizes) ? answer.sold_out_sizes : null;
  } catch {
    return null;
  }
}

async function call<T>(path: string, body?: object): Promise<T | Failed> {
  const deadline = Date.now() + GIVE_UP_AFTER;
  const attempt = new AbortController();
  const timer = setTimeout(() => attempt.abort(), GIVE_UP_AFTER);
  try {
    while (Date.now() < deadline) {
      if (!navigator.onLine) return { problem: "offline" };
      try {
        const res = await fetch(API + path, {
          method: body ? "POST" : "GET",
          cache: "no-store",
          headers: { Accept: "application/json", ...(body && { "Content-Type": "application/json" }) },
          body: body && JSON.stringify(body),
          signal: attempt.signal,
        });
        const answer = await res.json().catch(() => null);
        if (res.ok && answer) return answer as T;
        const problem = REFUSED[answer?.code];
        if (problem) return { problem, token: answer.token };
        if (res.status === 404) return { problem: "missing" };
        if (res.status === 429) return { problem: "busy" };
        if (res.status < 500) return { problem: "failed" };
      } catch {
        // The server is still starting, or the connection dropped.
      }
      await new Promise((done) => setTimeout(done, RETRY_AFTER));
    }
    return { problem: "failed" };
  } finally {
    clearTimeout(timer);
  }
}

export const startBooking = (details: { name: string; phone: string; email: string; size: string; token?: string; again?: boolean }) =>
  call<Started>("", details);
export const startPayment = (token: string, place: object = {}) => call<Started>(`${encodeURIComponent(token)}/pay/`, place);
export const getBooking = (token: string) => call<Booking>(`${encodeURIComponent(token)}/`);
export const returnUrl = (token: string) => `${API}${encodeURIComponent(token)}/return/`;
