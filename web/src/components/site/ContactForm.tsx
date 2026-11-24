"use client";

import { useState, type FormEvent } from "react";
import clsx from "clsx";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    // Honeypot
    if (data.get("website")) return;

    setStatus("sending");
    setError(null);
    try {
      const res = await fetch(`${API}/queries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          query: data.get("query"),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as Record<string, string[] | string>;
        const first = Object.values(body)[0];
        throw new Error(Array.isArray(first) ? first[0] : typeof first === "string" ? first : "Something went wrong.");
      }
      setStatus("sent");
      form.reset();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Could not send. Try again or email us.");
    }
  }

  if (status === "sent") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-guild-ink p-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/mascot/spider-excited.png" alt="" className="h-24 w-24 object-contain" />
        <p className="display text-2xl text-guild-bone">Got it.</p>
        <p className="text-sm text-guild-ash">We&apos;ll reply within a day. If it&apos;s urgent, drop into the store or DM us on Instagram.</p>
        <button onClick={() => setStatus("idle")} className="text-xs uppercase tracking-widest text-guild-red-glow underline underline-offset-4">
          Send another
        </button>
      </div>
    );
  }

  const field =
    "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-guild-bone placeholder:text-guild-ash/70 outline-none transition focus:border-guild-red focus:bg-white/[0.07]";

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-guild-ink p-6 md:p-8" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-guild-ash">Name</span>
          <input name="name" required maxLength={100} autoComplete="name" className={field} placeholder="Your name" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-guild-ash">Phone</span>
          <input name="phone" required maxLength={20} inputMode="tel" autoComplete="tel" className={field} placeholder="+91 98765 43210" />
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-guild-ash">Email</span>
        <input name="email" type="email" required autoComplete="email" className={field} placeholder="you@example.com" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-guild-ash">Message</span>
        <textarea name="query" required rows={5} className={clsx(field, "resize-y")} placeholder="Sizing, stock, a custom order, anything." />
      </label>
      {/* Honeypot — hidden from humans */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {error && <p className="text-sm text-guild-red-glow">{error}</p>}

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-xl bg-guild-red px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-guild-red-deep disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
