"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { site } from "@/lib/site";
import { getTicketNumber, isIndianMobile, type TicketProblem } from "./ticketNumber";

const MESSAGES: Record<TicketProblem, string> = {
  invalid: "That doesn’t look right. Enter your 10-digit mobile number.",
  not_listed: "We can’t find this number on our list. Check it’s the one you gave at the shop, or",
  busy: "Too many tries just now. Wait a minute, then try again.",
  offline: "You’re offline. Connect to the internet, then try again.",
  failed: "We couldn’t reach the shop’s server. Please try again.",
};

/** The phone is only ever sent to our own server, and never kept in the browser. */
export function NumberForm({ onNumber }: { onNumber: (ticketNumber: number) => void }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [problem, setProblem] = useState<TicketProblem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!isIndianMobile(phone)) {
      setProblem("invalid");
      inputRef.current?.focus();
      return;
    }
    const request = new AbortController();
    requestRef.current = request;
    setProblem(null);
    setBusy(true);
    const slowTimer = setTimeout(() => setSlow(true), 4_000);
    const result = await getTicketNumber(phone, request.signal);
    clearTimeout(slowTimer);
    if (request.signal.aborted) return;
    setBusy(false);
    setSlow(false);
    if ("number" in result) {
      inputRef.current?.blur(); // put the phone keyboard away so the ticket is in view
      onNumber(result.number);
    } else {
      setProblem(result.problem);
    }
  };

  return (
    <form className="gt-form" onSubmit={submit} noValidate>
      <label htmlFor="gt-phone">Enter your mobile number to get your ticket number</label>
      <div className="gt-field">
        <input
          ref={inputRef}
          id="gt-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={24}
          placeholder="10-digit mobile number"
          value={phone}
          readOnly={busy}
          aria-invalid={problem === "invalid" || problem === "not_listed"}
          aria-describedby="gt-form-note"
          onChange={(e) => {
            setPhone(e.target.value);
            setProblem(null);
          }}
        />
        <button type="submit" aria-disabled={busy}>{busy ? "Getting it…" : "Get my number"}</button>
      </div>
      <p id="gt-form-note" className="gt-note" data-problem={problem !== null} role="status">
        {problem ? MESSAGES[problem] : slow
          ? "Still working. This can take up to a minute, so keep this page open."
          : "Use the number you gave at the shop."}
        {problem === "not_listed" && (
          <> <a href={site.instagram} target="_blank" rel="noopener noreferrer">message us on Instagram</a>.</>
        )}
      </p>
    </form>
  );
}
