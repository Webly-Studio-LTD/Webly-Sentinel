"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-md border border-ink/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/70 transition-colors hover:border-ink/40 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper print:hidden"
    >
      ⎙ Print / Save PDF
    </button>
  );
}
