import Link from "next/link";
import { site } from "@/lib/site";

// The mark: a geometric "ai". A ring and a stem make the "a"; a stem and a dot make the "i".
// Drawn in the text colour with the dot in the accent colour, so it works on both themes.
export function Mark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="11" cy="19" r="6.25" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <rect x="17.25" y="11" width="3.5" height="16" rx="0.6" fill="currentColor" />
      <rect x="24.25" y="11" width="3.5" height="16" rx="0.6" fill="currentColor" />
      <circle cx="26" cy="5.75" r="2.4" fill="var(--accent)" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-fg" aria-label={`${site.name} home`}>
      <Mark />
      <span className="text-[15px] font-semibold tracking-tight">
        awesome<span className="text-muted">/</span>ai
      </span>
    </Link>
  );
}
