export function CellVisual() {
  return (
    <svg
      className="cell-art"
      viewBox="0 0 600 570"
      fill="none"
      aria-label="Abstract teal cells inside a microscope field; decorative illustration"
    >
      <defs>
        <radialGradient id="field">
          <stop stopColor="#251b46" />
          <stop offset="1" stopColor="#0b0b1c" />
        </radialGradient>
        <radialGradient id="cell">
          <stop stopColor="#58357c" stopOpacity=".5" />
          <stop offset=".65" stopColor="#7043a5" stopOpacity=".18" />
          <stop offset=".93" stopColor="#d1a0ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#573479" stopOpacity=".15" />
        </radialGradient>
        <radialGradient id="nucleus">
          <stop stopColor="#e1beff" />
          <stop offset=".45" stopColor="#a274ce" />
          <stop offset="1" stopColor="#653c88" stopOpacity=".2" />
        </radialGradient>
        <pattern id="grid" width="38" height="38" patternUnits="userSpaceOnUse">
          <path d="M38 0H0V38" stroke="#507f75" strokeOpacity=".09" />
        </pattern>
      </defs>
      <circle cx="305" cy="270" r="233" fill="url(#field)" />
      <circle
        cx="305"
        cy="270"
        r="257"
        stroke="#9973c6"
        strokeOpacity=".13"
        strokeDasharray="2 8"
      />
      <circle cx="305" cy="270" r="235" stroke="#7462ad" strokeOpacity=".22" />
      <circle cx="305" cy="270" r="220" fill="url(#grid)" />
      <g className="cell-float">
        {[
          { x: 260, y: 232, r: 95 },
          { x: 405, y: 331, r: 58 },
          { x: 177, y: 365, r: 44 },
          { x: 423, y: 153, r: 38 },
        ].map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r={c.r} fill="url(#cell)" />
            <ellipse
              cx={c.x}
              cy={c.y}
              rx={c.r * 0.95}
              ry={c.r * 0.97}
              stroke="#c6a2e5"
              strokeOpacity=".38"
              strokeWidth="1.4"
            />
            <circle
              cx={c.x + 8}
              cy={c.y - 4}
              r={c.r * 0.35}
              fill="url(#nucleus)"
            />
            <ellipse
              cx={c.x + 7}
              cy={c.y - 6}
              rx={c.r * 0.21}
              ry={c.r * 0.27}
              stroke="#d7b3f3"
              strokeOpacity=".3"
            />
            {Array.from({ length: 22 }, (_, j) => (
              <circle
                key={j}
                cx={Number(
                  (
                    c.x +
                    Math.cos(j * 2.4) * c.r * (0.4 + (j % 3) * 0.13)
                  ).toFixed(4),
                )}
                cy={Number(
                  (
                    c.y +
                    Math.sin(j * 2.4) * c.r * (0.4 + (j % 3) * 0.13)
                  ).toFixed(4),
                )}
                r={1 + (j % 3)}
                fill="#bb8edd"
                opacity={0.17 + (j % 4) * 0.06}
              />
            ))}
          </g>
        ))}
      </g>
      {Array.from({ length: 60 }, (_, i) => (
        <circle
          key={i}
          cx={105 + ((i * 83) % 405)}
          cy={75 + ((i * 137) % 390)}
          r={i % 3 === 0 ? 2 : 1}
          fill="#b7a1d5"
          opacity={0.1 + (i % 4) * 0.08}
        />
      ))}
      <path
        d="M305 24V42M305 498V516M53 270H71M540 270H558"
        stroke="#b49fd0"
        strokeOpacity=".5"
      />
      <path
        d="M398 93h65v25M98 418v28h67"
        stroke="#b99bcf"
        strokeOpacity=".4"
      />
      <text x="415" y="433" fill="#9d87b5" fontSize="10" letterSpacing="2">
        ILLUSTRATIVE VIEW
      </text>
    </svg>
  );
}
