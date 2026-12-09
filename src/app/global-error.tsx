"use client";

/** Last-resort screen if the root layout itself fails. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "flex", height: "100vh", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
        <h1 style={{ fontSize: 18 }}>Home Designer hit a problem</h1>
        <button onClick={reset} style={{ padding: "8px 16px", borderRadius: 8, background: "#1c1917", color: "white", border: 0 }}>
          Reload
        </button>
      </body>
    </html>
  );
}
