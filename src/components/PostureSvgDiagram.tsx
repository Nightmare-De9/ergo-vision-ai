/**
 * Clean Swiss technical SVG showing the 7 MediaPipe upper-body landmarks
 * and geometric angle definitions used in both Python training and browser inference.
 */
export default function PostureSvgDiagram() {
  return (
    <div className="border border-rule bg-paper-card p-6 md:p-8">
      <div className="flex items-center justify-between text-xs font-mono text-ink-muted pb-4 border-b border-rule">
        <span>Fig. 01 — Upper-body landmark vector model</span>
        <span>7 joints · 34 features</span>
      </div>

      <svg
        viewBox="0 0 560 300"
        className="w-full h-auto mt-4"
        role="img"
        aria-label="Diagram of frontal and sagittal upper-body landmarks used by ErgoVision"
      >
        {/* Background hairline grid */}
        <g stroke="#E5E1D8" strokeWidth="1">
          <line x1="280" y1="16" x2="280" y2="284" />
          <line x1="40" y1="226" x2="520" y2="226" strokeDasharray="4 4" />
        </g>

        {/* Left panel: Frontal view */}
        <text x="40" y="34" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          A. Frontal plane (lateral tilt & shoulder roll)
        </text>

        {/* vertical plumb reference */}
        <line x1="145" y1="62" x2="145" y2="245" stroke="#CFCBC2" strokeWidth="1" strokeDasharray="3 3" />

        {/* torso edges */}
        <line x1="112" y1="126" x2="178" y2="126" stroke="#111111" strokeWidth="2" />
        <line x1="112" y1="126" x2="122" y2="226" stroke="#111111" strokeWidth="1.5" />
        <line x1="178" y1="126" x2="168" y2="226" stroke="#111111" strokeWidth="1.5" />
        <line x1="122" y1="226" x2="168" y2="226" stroke="#111111" strokeWidth="2" />

        {/* ears to nose */}
        <line x1="127" y1="86" x2="145" y2="94" stroke="#5F5C55" strokeWidth="1.2" />
        <line x1="163" y1="86" x2="145" y2="94" stroke="#5F5C55" strokeWidth="1.2" />

        {/* spine vector */}
        <line x1="145" y1="226" x2="145" y2="126" stroke="#E84B1B" strokeWidth="2" />

        {/* joints */}
        {[
          { cx: 145, cy: 94, label: 'nose (0)', lx: 154, ly: 99 },
          { cx: 127, cy: 86, label: 'L ear (7)', lx: 64, ly: 88 },
          { cx: 163, cy: 86, label: 'R ear (8)', lx: 171, ly: 88 },
          { cx: 112, cy: 126, label: 'L sh (11)', lx: 50, ly: 130 },
          { cx: 178, cy: 126, label: 'R sh (12)', lx: 186, ly: 130 },
          { cx: 122, cy: 226, label: 'L hip (23)', lx: 52, ly: 230 },
          { cx: 168, cy: 226, label: 'R hip (24)', lx: 176, ly: 230 },
        ].map((pt) => (
          <g key={pt.label}>
            <circle cx={pt.cx} cy={pt.cy} r="4.5" fill="#111111" stroke="#FAF9F6" strokeWidth="1.5" />
            <text x={pt.lx} y={pt.ly} fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
              {pt.label}
            </text>
          </g>
        ))}

        {/* hip midpoint origin */}
        <circle cx="145" cy="226" r="4" fill="#E84B1B" />
        <text x="108" y="252" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#E84B1B">
          origin (0, 0, 0)
        </text>
        <text x="152" y="178" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#E84B1B">
          1.0 TL
        </text>

        {/* Right panel: Sagittal view */}
        <text x="308" y="34" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          B. Sagittal plane (forward / backward lean)
        </text>

        {/* vertical reference from hip */}
        <line x1="395" y1="62" x2="395" y2="245" stroke="#CFCBC2" strokeWidth="1" strokeDasharray="3 3" />

        {/* angled spine (forward lean example) */}
        <line x1="395" y1="226" x2="438" y2="128" stroke="#E84B1B" strokeWidth="2.2" />
        {/* head forward offset */}
        <line x1="438" y1="128" x2="468" y2="96" stroke="#111111" strokeWidth="1.5" />
        <line x1="438" y1="128" x2="438" y2="96" stroke="#9A958B" strokeWidth="1" strokeDasharray="2 2" />
        <line x1="438" y1="96" x2="468" y2="96" stroke="#111111" strokeWidth="1.2" />

        {/* angle arc */}
        <path d="M 395 170 A 56 56 0 0 1 417 175" fill="none" stroke="#E84B1B" strokeWidth="1.5" />
        <text x="415" y="166" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#E84B1B">
          θ sag
        </text>

        <circle cx="395" cy="226" r="5" fill="#E84B1B" />
        <circle cx="438" cy="128" r="5" fill="#111111" stroke="#FAF9F6" strokeWidth="1.5" />
        <circle cx="468" cy="96" r="4.5" fill="#111111" stroke="#FAF9F6" strokeWidth="1.5" />

        <text x="348" y="252" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          hip midpoint
        </text>
        <text x="448" y="132" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          shoulder mid
        </text>
        <text x="476" y="99" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          nose
        </text>
        <text x="424" y="84" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          head fwd (−Z)
        </text>
        <text x="308" y="274" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#5F5C55">
          TLF mean: +28.1° · TUP mean: +0.7° · TLB mean: −17.1°
        </text>
      </svg>
    </div>
  );
}
