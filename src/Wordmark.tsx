/**
 * VisaMOTion typographic wordmark.
 *
 * Drawn as inline SVG so the logo keeps its exact metrics at every size and in
 * the installed PWA: "Visa" and "ion" in ink, "MOT" carrying the brand gradient
 * (#007AFF -> #7A5CFA) with an orbital dot over the i.
 */
export function Wordmark({
  size = 17,
  tone = "ink",
}: {
  size?: number;
  tone?: "ink" | "light";
}) {
  const ink = tone === "light" ? "#ffffff" : "#0b1020";
  const height = size * 1.32;
  return (
    <svg
      role="img"
      aria-label="VisaMOTion"
      height={height}
      width={size * 7.35}
      viewBox="0 0 147 26"
      style={{ display: "block", overflow: "visible" }}
    >
      <defs>
        <linearGradient id="vm-brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#007AFF" />
          <stop offset="55%" stopColor="#3D86FF" />
          <stop offset="100%" stopColor="#7A5CFA" />
        </linearGradient>
      </defs>
      <text
        x="0"
        y="20"
        fontFamily='-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif'
        fontSize="23"
        fontWeight="800"
        letterSpacing="-0.9"
        fill={ink}
      >
        Visa
        <tspan fill="url(#vm-brand)">MOT</tspan>
        ion
      </text>
      <circle cx="88.5" cy="3.6" r="2.1" fill="url(#vm-brand)" />
    </svg>
  );
}
