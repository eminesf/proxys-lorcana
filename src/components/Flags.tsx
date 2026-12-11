// Bandeiras em SVG: emojis de bandeira não aparecem no Windows (viram "US"/"BR").

export function FlagUS({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 19 10" className={className} aria-hidden>
      <rect width="19" height="10" fill="#b22234" />
      {[1, 3, 5, 7, 9].map((i) => (
        <rect key={i} y={(i * 10) / 13} width="19" height={10 / 13} fill="#fff" />
      ))}
      <rect width="7.6" height={(7 * 10) / 13} fill="#3c3b6e" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4].map((c) => (
          <circle key={`${r}-${c}`} cx={0.8 + c * 1.5 + (r % 2) * 0.75} cy={0.7 + r * 1.35} r={0.28} fill="#fff" />
        ))
      )}
    </svg>
  );
}

export function FlagBR({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 14" className={className} aria-hidden>
      <rect width="20" height="14" fill="#009c3b" />
      <polygon points="10,1.4 18.4,7 10,12.6 1.6,7" fill="#ffdf00" />
      <circle cx="10" cy="7" r="3.4" fill="#002776" />
      <path d="M6.7 6.3 Q10 5.6 13.3 7.6" stroke="#fff" strokeWidth="0.55" fill="none" />
    </svg>
  );
}
