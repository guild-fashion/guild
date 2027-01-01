"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { formatINR } from "@/lib/api";
import { drop, dropPath } from "@/lib/catalog";
import { instagramHandle, site } from "@/lib/site";
import { track } from "@/lib/visits";
import { getBooking, startPayment, type Booking, type Problem } from "./api";
import { FeeRule } from "./FeeRule";
import { Field, focusField, MESSAGES, NOTE_ID } from "./Field";
import { loadRazorpay, pay } from "./razorpay";

const LOOK_AGAIN_AFTER = 3_000;
const STOP_LOOKING_AFTER = 60_000;
const owes = (b: Booking) => b.state === "unpaid" || b.state === "balance_due";
const PLACE = ["address", "pincode", "city", "state"] as const;

/** The customer's own page: receipt now, and where the balance is paid later. */
export function BookingView({ token, justPaid }: { token: string; justPaid: boolean }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [confirming, setConfirming] = useState(justPaid);
  const [late, setLate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const look = useCallback(async () => {
    const answer = await getBooking(token);
    if ("problem" in answer) setProblem(answer.problem);
    else setBooking(answer);
    return answer;
  }, [token]);

  // After paying, ask until the server has heard from Razorpay.
  useEffect(() => {
    let stopped = false;
    const until = Date.now() + STOP_LOOKING_AFTER;
    (async () => {
      while (!stopped) {
        const answer = await look();
        if (stopped) return;
        // "Sold out" can also be a payment we have not heard about yet.
        const waiting = confirming && !("problem" in answer) && (owes(answer) || answer.state === "sold_out");
        if (!waiting || Date.now() > until) {
          if (waiting) setLate(true);
          else if (confirming && "state" in answer && answer.state === "booked") track("paid");
          // A saved link must not claim "just paid" when it is opened again later.
          window.history.replaceState(null, "", window.location.pathname);
          setConfirming(false);
          return;
        }
        await new Promise((next) => setTimeout(next, LOOK_AGAIN_AFTER));
      }
    })();
    return () => { stopped = true; };
  }, [confirming, look]);

  const due = booking !== null && owes(booking);
  useEffect(() => { if (due) loadRazorpay().catch(() => {}); }, [due]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !booking) return;
    const data = new FormData(form.current!);
    const place = Object.fromEntries(PLACE.map((k) => [k, String(data.get(k) ?? "").trim()]));
    if (booking.state === "balance_due") {
      const wrong = PLACE.find((k) => (k === "pincode" ? !/^[1-9]\d{2}\s?\d{3}$/.test(place[k]) : !place[k]));
      if (wrong) {
        setProblem(wrong);
        return focusField(form.current, wrong);
      }
    }
    setProblem(null);
    setClosed(false);
    setLate(false);
    setBusy(true);
    const started = await startPayment(token, place);
    if ("problem" in started) {
      setProblem(started.problem);
      if (started.problem === "sold_out" || started.problem === "size_sold_out") await look();
      else focusField(form.current, started.problem);
    } else if (!started.checkout) {
      await look();
    } else {
      if (booking.state === "unpaid") track("pay", { booking: token });
      try {
        if ((await pay(token, started.checkout)) === "finished") setConfirming(true);
        else {
          const now = await look();
          setClosed("state" in now && owes(now));
          if (booking.state === "unpaid" && "state" in now && owes(now)) track("pay_closed");
        }
      } catch {
        setProblem("payment");
      }
    }
    setBusy(false);
  };

  if (!booking) {
    return (
      <div role="status">
        <h1 className="display co-title">{problem ? "Not found" : "One moment"}</h1>
        <p className="mt-5 leading-relaxed">{problem ? MESSAGES[problem] : confirming ? "Checking your payment with the bank. Keep this page open." : "Opening your booking."}</p>
        {problem && <Help />}
      </div>
    );
  }

  const { state, code, size, fee, balance, delivery } = booking;
  const rest = balance + delivery;
  const amount = state === "unpaid" ? fee : rest;
  const included = delivery ? ` (${formatINR(delivery)} delivery included)` : "";
  const over = { cancelled: "Cancelled", sold_out: "Sold out", refund_due: "Not needed", refunded: "Not needed" } as Partial<Record<Booking["state"], string>>;
  const first = { unpaid: "Not paid", sold_out: "Not paid", cancelled: "Cancelled", refund_due: "To be refunded", refunded: "Refunded" } as Partial<Record<Booking["state"], string>>;
  const second = over[state] ?? (state === "paid" ? "Paid" : state === "balance_due" ? "Due now" : "When it's ready");
  const [title, text] = confirming
    ? ["One moment", "Checking your payment with the bank. Keep this page open."]
    : {
        unpaid: ["Not paid yet", `Pay ${formatINR(fee)} to hold your size.`],
        booked: ["It's yours", `We have your ${formatINR(fee)}. When the shirts are ready we send you a link to pay the remaining ${formatINR(rest)}${included} and tell us where to deliver it.`],
        balance_due: ["It's ready", `Pay the remaining ${formatINR(rest)}${included} and tell us where to send it.`],
        paid: ["Paid in full", "Your shirt goes out to the address you gave us. We message you when it's on the way."],
        sold_out: ["Sold out", "The last shirt went before this booking was paid, so nothing is held for you. If money left your account, message us with your booking number."],
        refund_due: ["Refund coming", "There is no shirt held for you on this booking. We are sending your money back. Message us if you have a question about it."],
        refunded: ["Refunded", "We sent your money back. Banks can take a few days to show it. Message us if it does not arrive."],
        cancelled: ["Cancelled", `This booking was cancelled, so no shirt is held for you. The ${formatINR(fee)} booking fee is not refunded when you cancel. If you did not ask for this, message us.`],
      }[state];

  return (
    <>
      <div role="status">
        <h1 className="display co-title">{title}</h1>
        <p className="mt-5 max-w-md leading-relaxed">{text}</p>
      </div>

      <div key={confirming ? "wait" : state} className={`co-tag ${!confirming && (state === "booked" || state === "paid") ? "is-held" : ""}`}>
        <span aria-hidden className="co-thread" />
        <p className="text-sm">{drop.name}, size {size}</p>
        <p className="display co-code">{code}</p>
        <dl className="text-sm tabular-nums">
          <div><dt>Booking fee, {formatINR(fee)}</dt><dd>{first[state] ?? "Paid"}</dd></div>
          <div><dt>Balance, {formatINR(balance)}</dt><dd>{second}</dd></div>
          {delivery > 0 && <div><dt>Delivery, {formatINR(delivery)}</dt><dd>{second}</dd></div>}
        </dl>
      </div>

      {due && !confirming && (
        <form ref={form} onSubmit={submit} noValidate className="mt-7 max-w-md">
          {state === "balance_due" && (
            <div className="mb-5 grid gap-4" onChange={() => setProblem(null)}>
              <Field label="House and street" name="address" autoComplete="street-address" maxLength={300} readOnly={busy} problem={problem} />
              <div className="grid grid-cols-2 gap-4">
                <Field label="Pincode" name="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={7} readOnly={busy} problem={problem} />
                <Field label="City or town" name="city" autoComplete="address-level2" maxLength={80} readOnly={busy} problem={problem} />
              </div>
              <Field label="State" name="state" autoComplete="address-level1" maxLength={80} readOnly={busy} problem={problem} />
            </div>
          )}
          {state === "unpaid" && <FeeRule fee={fee} />}
          <button type="submit" aria-disabled={busy} className="sw-cta">{busy ? "Opening payment…" : `Pay ${formatINR(amount)}`}</button>
          <p id={NOTE_ID} role="status" className={problem ? "sw-problem mt-3 text-sm" : "mt-3 text-sm leading-relaxed opacity-80"}>
            {problem ? MESSAGES[problem]
              : late ? "Your bank hasn't confirmed the payment yet. If money left your account, don't pay again: open this page again in a few minutes."
              : closed ? "Payment not finished. You can try again."
              : "UPI or card, through Razorpay."}
          </p>
        </form>
      )}

      {state === "booked" && !confirming && (
        <p className="mt-6 max-w-md text-sm leading-relaxed opacity-80">Save this page. It is your receipt, and it is where you pay the balance.</p>
      )}
      <Help />
    </>
  );
}

function Help() {
  return (
    <p className="mt-6 text-sm opacity-80">
      Something wrong? Message <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{instagramHandle}</a> with your booking number.
      {" "}<Link href={dropPath} className="underline underline-offset-4">See the shirt</Link>
    </p>
  );
}
