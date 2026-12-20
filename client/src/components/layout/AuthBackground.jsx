const BUBBLES = [
  { size: 220, top: '-70px', left: '-60px', duration: '18s', delay: '0s', opacity: 0.9 },
  { size: 150, top: '12%', right: '-40px', duration: '14s', delay: '1.5s', opacity: 0.85 },
  { size: 110, bottom: '18%', left: '6%', duration: '12s', delay: '0.8s', opacity: 0.75 },
  { size: 190, bottom: '-75px', right: '8%', duration: '17s', delay: '2s', opacity: 0.8 },
  { size: 72, top: '26%', left: '16%', duration: '10s', delay: '3s', opacity: 0.7 },
  { size: 54, top: '62%', right: '18%', duration: '9s', delay: '1s', opacity: 0.65 },
  { size: 130, top: '48%', left: '-45px', duration: '15s', delay: '4s', opacity: 0.6 },
  { size: 42, top: '14%', left: '42%', duration: '8s', delay: '2.5s', opacity: 0.65 },
  { size: 88, bottom: '8%', left: '38%', duration: '13s', delay: '0.4s', opacity: 0.55 },
  { size: 64, top: '38%', right: '10%', duration: '11s', delay: '3.2s', opacity: 0.7 },
];

export default function AuthBackground({ children }) {
  return (
    <div className="auth-gradient relative flex min-h-screen flex-col items-center justify-center overflow-x-clip px-4 py-12">
      {/* Decorative floating bubbles behind auth card */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {BUBBLES.map((b, idx) => (
          <div
            key={idx}
            className="auth-bubble"
            style={{
              width: `${b.size}px`,
              height: `${b.size}px`,
              top: b.top,
              right: b.right,
              bottom: b.bottom,
              left: b.left,
              opacity: b.opacity,
              animationDuration: b.duration,
              animationDelay: b.delay,
            }}
          />
        ))}
      </div>

      {/* Foreground auth content */}
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}
