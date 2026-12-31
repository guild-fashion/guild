import { formatINR } from "@/lib/api";

/**
 * The founder's rule for the booking fee, shown at every button that takes it.
 * Keep it the same as the terms, the returns policy, the FAQ and the emails in
 * backend/store/booking_email.py.
 */
export function FeeRule({ fee }: { fee: number }) {
  return (
    <p className="mb-5 text-sm leading-relaxed">
      <strong>If you cancel, the {formatINR(fee)} is not refunded.</strong> If we cancel, sell too many or can&apos;t deliver, you get it back.
    </p>
  );
}
