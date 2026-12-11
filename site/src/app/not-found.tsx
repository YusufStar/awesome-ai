import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-32 text-center">
      <p className="font-mono text-sm text-accent">404</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">This page isn&apos;t on the list.</h1>
      <p className="mt-4 text-muted">It may have moved, or the category was renamed.</p>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center rounded-full bg-inverse px-5 text-sm font-medium text-inverse-fg"
      >
        Back to the list
      </Link>
    </div>
  );
}
