interface ScoreGaugeProps {
  score: number; // 0–100
}

// Semicircular signal gauge — the report's signature element.
// Rendered inside the dark header band; a faint radar sweep rotates behind it
// (disabled under prefers-reduced-motion via .radar-sweep in globals.css).
export default function ScoreGauge({ score }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const R = 80;
  const ARC_LENGTH = Math.PI * R; // semicircle
  const offset = ARC_LENGTH * (1 - clamped / 100);

  return (
    <div className="relative flex flex-col items-center">
      {/* Radar sweep + faint rings, decorative only */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-4 overflow-hidden rounded-full print:hidden"
      >
        <div
          className="radar-sweep h-full w-full rounded-full opacity-25"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(10,166,184,0.55), rgba(10,166,184,0.08) 70deg, transparent 90deg)",
          }}
        />
        <div className="absolute inset-3 rounded-full border border-paper/5" />
        <div className="absolute inset-8 rounded-full border border-paper/5" />
      </div>

      <svg
        viewBox="0 0 200 112"
        className="relative w-44 sm:w-48"
        role="img"
        aria-label={`Opportunity score: ${clamped} out of 100`}
      >
        {/* track */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="rgba(244,246,248,0.12)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* value arc */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#0AA6B8"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTH}
          strokeDashoffset={offset}
        />
      </svg>

      {/* numeric readout — mono, per the data-is-mono rule */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-0.5">
        <span className="font-mono text-4xl font-semibold tracking-tight text-paper">
          {clamped}
        </span>
      </div>
      <p className="relative mt-2 font-mono text-[10px] uppercase tracking-[0.3em] text-paper/60">
        Opportunity score
      </p>
    </div>
  );
}
