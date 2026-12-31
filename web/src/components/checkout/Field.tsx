import type { InputHTMLAttributes } from "react";
import type { Problem } from "./api";

export const MESSAGES: Record<Problem, string> = {
  size: "Pick a size first.",
  name: "Enter your name.",
  phone: "Enter your 10-digit mobile number.",
  email: "Enter your email address, like name@gmail.com.",
  address: "Enter your house and street.",
  city: "Enter your city or town.",
  state: "Enter your state.",
  pincode: "Enter your 6-digit pincode.",
  already_booked: "This number already has a pre-booking in this size.",
  sold_out: "Every shirt is taken. You have not been charged.",
  size_sold_out: "That size just sold out. Pick another size. You have not been charged.",
  all_held: "Someone is paying for the last shirt right now. If they don't finish, it opens up again: try in 20 minutes. You have not been charged.",
  payment: "Payments aren't opening right now. Try again in a minute.",
  busy: "Too many tries just now. Wait a minute, then try again.",
  offline: "You're offline. Connect to the internet, then try again.",
  missing: "We can't find this booking. Check that you opened the whole link.",
  failed: "Something went wrong on our side. Try again.",
};

export const NOTE_ID = "checkout-note";

export function Field({ label, name, problem, ...input }: { label: string; name: Problem; problem: Problem | null } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="sw-field">
      <span>{label}</span>
      <input name={name} aria-invalid={problem === name} aria-describedby={NOTE_ID} {...input} />
    </label>
  );
}

/** Puts the cursor on the field that needs fixing. */
export function focusField(form: HTMLFormElement | null, problem: Problem) {
  form?.querySelector<HTMLElement>(problem === "size" || problem === "size_sold_out" ? ".sw-size:enabled" : `[name=${problem}]`)?.focus();
}
