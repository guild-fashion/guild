"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { isIndianMobile } from "@/lib/phone";
import { formatINR } from "@/lib/api";
import { drop, dropPath } from "@/lib/catalog";
import { track } from "@/lib/visits";
import { getBooking, startBooking, type Problem } from "./api";
import { FeeRule } from "./FeeRule";
import { Field, focusField, MESSAGES, NOTE_ID } from "./Field";
import { loadRazorpay, pay } from "./razorpay";
import { useSoldOut } from "./useSoldOut";

/** `children` is the price in words, shown while there is something to book. */
export function CheckoutForm({ fee, rest, children }: { fee: number; rest: number; children: ReactNode }) {
  const router = useRouter();
  const [size, setSize] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [closed, setClosed] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const token = useRef<string | undefined>(undefined);
  const soldOut = useSoldOut();

  useEffect(() => {
    loadRazorpay().catch(() => {}); // tried again on submit
  }, []);

  const cut = size ? drop.measurements[size] : null;
  const clear = () => { setProblem(null); setClosed(false); };

  const submit = async (again = false) => {
    if (busy) return;
    const data = new FormData(form.current!);
    const [name, phone, email] = ["name", "phone", "email"].map((k) => String(data.get(k)).trim());
    const wrong: Problem | null =
      !size ? "size" : !name ? "name" : !isIndianMobile(phone) ? "phone" : !/^\S+@\S+\.\S+$/.test(email) ? "email" : null;
    if (!size || wrong) {
      setProblem(wrong);
      if (wrong) focusField(form.current, wrong);
      return;
    }
    clear();
    setBusy(true);
    const slowTimer = setTimeout(() => setSlow(true), 4000);
    const started = await startBooking({ name, phone, email, size, token: token.current, again });
    clearTimeout(slowTimer);
    setSlow(false);
    if (started.token) token.current = started.token;
    if ("problem" in started) {
      setProblem(started.problem);
      setBusy(false);
      if (started.problem === "sold_out") return soldOut.markAll();
      if (started.problem === "size_sold_out") {
        setSize(null);
        await soldOut.refresh();
      }
      return focusField(form.current, started.problem);
    }

    const page = `/booking/${started.token}`;
    if (!started.checkout) return router.push(page);
    track("pay", { booking: started.token });
    try {
      if ((await pay(started.token, started.checkout)) === "finished") return router.push(`${page}?confirming=1`);
    } catch {
      setProblem("payment");
      return setBusy(false);
    }
    // Closed the window, but a UPI payment may still have gone through.
    const now = await getBooking(started.token);
    if ("state" in now && now.state !== "unpaid") return router.push(page);
    track("pay_closed");
    setClosed(true);
    setBusy(false);
  };

  // Never pull the form away from someone who is in the middle of paying.
  if (soldOut.all && !busy) return <SoldOut justMissed={problem === "sold_out"} />;

  return (
    <form ref={form} onSubmit={(e: FormEvent) => { e.preventDefault(); submit(); }} noValidate>
      <h1 className="display co-title">Pre-book</h1>
      {children}
      <div className="flex items-center justify-between text-xs opacity-80">
        <span id="size-label">Size</span>
        <Link href="/size-guide" className="underline underline-offset-4">Size guide</Link>
      </div>
      <div className="mt-2 flex gap-2" role="group" aria-labelledby="size-label">
        {drop.sizes.map((s) => (
          <button key={s} type="button" disabled={busy || soldOut.sizes.includes(s)} aria-pressed={size === s} onClick={() => { setSize(s); clear(); track("size", { size: s }); }} className="sw-size flex-1">
            {s}
          </button>
        ))}
      </div>
      <p className="mt-2 min-h-5 text-xs tabular-nums opacity-80" aria-live="polite">
        {cut && `Shirt measures: chest ${cut.chest} in, shoulder ${cut.shoulder} in, length ${cut.length} in`}
      </p>
      <div className="mt-4 grid gap-4" onChange={clear}>
        <Field label="Name" name="name" autoComplete="name" maxLength={120} readOnly={busy} problem={problem} />
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" maxLength={24} readOnly={busy} problem={problem} />
        <Field label="Email, for your receipt and payment link" name="email" type="email" autoComplete="email" maxLength={254} readOnly={busy} problem={problem} />
      </div>

      <dl className="co-sum">
        <div className="is-now"><dt>Pay now</dt><dd>{formatINR(fee)}</dd></div>
        <div><dt>When it&apos;s ready, with delivery</dt><dd>{formatINR(rest)}</dd></div>
      </dl>

      <FeeRule fee={fee} />
      <button type="submit" aria-disabled={busy} className="sw-cta">
        {busy ? "Opening payment…" : `Pay ${formatINR(fee)} and pre-book`}
      </button>
      <p id={NOTE_ID} role="status" className={problem ? "sw-problem mt-3 text-sm" : "mt-3 text-sm leading-relaxed opacity-80"}>
        {problem ? MESSAGES[problem]
          : closed ? "Payment not finished, so nothing is booked yet. Your details are still here."
          : slow ? "Still working. This can take up to a minute, so keep this page open."
          : "UPI or card, through Razorpay. We never see your card number or PIN."}
      </p>
      {problem === "already_booked" && (
        <button type="button" onClick={() => submit(true)} className="sw-more">Pre-book one more</button>
      )}
      <p className="mt-4 text-xs opacity-70">
        By paying you agree to our <Link href="/policies/terms" className="underline underline-offset-4">terms</Link> and{" "}
        <Link href="/policies/returns" className="underline underline-offset-4">returns policy</Link>.
      </p>
    </form>
  );
}

function SoldOut({ justMissed }: { justMissed: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  // The form was much taller, so someone at the pay button would be left at the footer.
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div>
      <h1 ref={title} tabIndex={-1} className="display co-title outline-none">Sold out</h1>
      <p className="mt-4 leading-relaxed">
        Every {drop.name} is taken. {justMissed && "The last one went before you got to pay, so you have not been charged."}
      </p>
      <p className="mt-4 text-sm leading-relaxed opacity-80">Already pre-booked? Yours is safe. Your booking page works as before.</p>
      <Link href={dropPath} className="sw-more">See the shirt</Link>
    </div>
  );
}
