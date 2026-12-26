export default function SdgsPage() {
  const supporting = [
    {
      num: 'SDG 9',
      title: 'Industry, Innovation and Infrastructure',
      desc: 'By pairing lightweight neural networks with browser-native inference, ErgoVision shows that meaningful AI tools do not require expensive cloud GPUs or proprietary hardware.',
      target: 'Target 9.5 — Accessible, human-centred scientific innovation.',
    },
    {
      num: 'SDG 12',
      title: 'Responsible Consumption and Production',
      desc: 'Zero server round-trips, zero video storage, and a 40 KB LiteRT model reduce unnecessary cloud compute, bandwidth, and data-centre energy footprint.',
      target: 'Target 12.2 — Efficient use of digital & energy resources.',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-16">
      <header className="space-y-4 pb-8 border-b border-rule max-w-3xl">
        <p className="text-xs font-mono text-accent">Sustainable Development Goals</p>
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.06]">
          How posture awareness connects to global well-being.
        </h1>
        <p className="text-base md:text-lg text-ink-muted leading-relaxed">
          Students and desk workers spend hours every day seated in front of screens. ErgoVision
          aligns primarily with <strong className="text-ink font-medium">UN SDG 3</strong> and{' '}
          <strong className="text-ink font-medium">UN SDG 8</strong>, turning everyday computer
          vision into accessible preventive awareness.
        </p>
      </header>

      {/* Primary SDG 3 & SDG 8 */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <article className="border-t-2 border-ink pt-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-xs text-accent">Primary Goal · 01</span>
            <span className="font-mono text-xs text-ink-muted">United Nations</span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            SDG 3 — Good Health and Well-Being
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Ensure healthy lives and promote well-being for all at all ages. Prolonged sitting in
            forward-leaned or asymmetrical positions can contribute to discomfort, eye strain, and
            fatigue among students and young professionals.
          </p>
          <div className="border-t border-rule pt-4 space-y-3 text-sm">
            <div>
              <span className="font-medium text-ink">How ErgoVision helps:</span>{' '}
              <span className="text-ink-muted">
                Real-time visual feedback and sustained-lean notices prompt users to readjust their
                seat, monitor height, or take a short movement break before discomfort builds up.
              </span>
            </div>
            <div>
              <span className="font-medium text-ink">Preventive, not clinical:</span>{' '}
              <span className="text-ink-muted">
                ErgoVision promotes everyday ergonomic literacy and movement habits without claiming
                to diagnose or treat medical conditions.
              </span>
            </div>
            <div className="font-mono text-xs text-ink-muted pt-1">
              Linked focus: Target 3.4 (non-communicable health promotion &amp; well-being)
            </div>
          </div>
        </article>

        <article className="border-t-2 border-accent pt-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-xs text-accent">Primary Goal · 02</span>
            <span className="font-mono text-xs text-ink-muted">United Nations</span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            SDG 8 — Decent Work and Economic Growth
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Promote sustained, inclusive, and sustainable economic growth, full and productive
            employment, and decent work for all—including safe, comfortable desk environments.
          </p>
          <div className="border-t border-rule pt-4 space-y-3 text-sm">
            <div>
              <span className="font-medium text-ink">How ErgoVision helps:</span>{' '}
              <span className="text-ink-muted">
                Modern study and office work relies heavily on laptops and desks that are rarely
                fitted properly. Session reports highlight practical, low-cost workstation fixes
                such as centering a screen or raising a laptop.
              </span>
            </div>
            <div>
              <span className="font-medium text-ink">Privacy-safe workplace design:</span>{' '}
              <span className="text-ink-muted">
                Because zero images leave the user&rsquo;s device, ErgoVision demonstrates how
                workplace wellness tools can respect worker autonomy instead of enabling surveillance.
              </span>
            </div>
            <div className="font-mono text-xs text-ink-muted pt-1">
              Linked focus: Target 8.8 (safe and secure working environments)
            </div>
          </div>
        </article>
      </section>

      {/* Supporting SDGs */}
      <section className="border-t border-rule pt-12 space-y-8">
        <div>
          <p className="text-xs font-mono text-ink-muted mb-2">Supporting connections</p>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
            Secondary goals reinforced by our architecture
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-rule border-t border-b border-rule">
          {supporting.map((item) => (
            <div
              key={item.num}
              className="py-7 md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="font-mono text-xs text-accent">{item.num}</div>
                <h3 className="font-display text-xl font-semibold text-ink">{item.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{item.desc}</p>
              </div>
              <div className="font-mono text-xs text-ink-muted pt-4 border-t border-rule/70">
                {item.target}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Honest impact note */}
      <section className="border border-rule bg-paper-card p-6 md:p-8 text-sm text-ink-muted leading-relaxed space-y-2">
        <h3 className="font-display text-base font-semibold text-ink">
          Realistic scope of a student prototype
        </h3>
        <p>
          A browser posture tool alone does not replace properly sized chairs, physical breaks, or
          professional ergonomic evaluations. ErgoVision aims to make people more aware of their
          sitting habits and show how responsible, privacy-first AI can support everyday health and
          decent study/work environments.
        </p>
      </section>
    </div>
  );
}
