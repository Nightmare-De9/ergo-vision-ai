import { PageId } from '../utils/types';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

const TEAM = [
  {
    name: 'Prasidhi Pandey',
    role: 'Group Leader & Media Lead',
    bio: 'Coordinates timelines, leads video production, edits footage, and maintains the logbook records.',
  },
  {
    name: 'Bharti Kumari',
    role: 'Research & Testing Lead',
    bio: 'Conducts literature research, coordinates user testing sessions, handles communications, and collects feedback.',
  },
  {
    name: 'Vishwajith S',
    role: 'AI & Data Specialist',
    bio: 'Sources datasets, trains pose estimation ML models, designs prototype interface, and writes core logic.',
  },
];

export default function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-14">
      <header className="space-y-4 pb-8 border-b border-rule max-w-3xl">
        <p className="text-xs font-mono text-accent">About &amp; academic project</p>
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.06]">
          Posture, with perspective—built by students of Army Public School Bhopal.
        </h1>
        <p className="text-base md:text-lg text-ink-muted leading-relaxed">
          ErgoVision is a Class XII Artificial Intelligence (417) research project exploring how
          real-time computer vision and an original neural network can promote sitting posture
          awareness without sending a single camera frame over the internet.
        </p>
      </header>

      <figure className="space-y-2.5">
        <div className="aspect-[16/9] max-h-[460px] w-full overflow-hidden border border-rule bg-paper-soft">
          <img
            src="/src/assets/images/research_studio_wide_1798273149841.jpg"
            alt="Wide architectural view of a calm daylight design and research studio with timber worktables"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <figcaption className="flex items-center justify-between text-xs font-mono text-ink-muted">
          <span>Plate 03 — Everyday study and desk environments</span>
          <span>Academic session 2026–27</span>
        </figcaption>
      </figure>

      {/* Our Team */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 border-t border-rule pt-10">
        <div className="md:col-span-4 space-y-2">
          <h2 className="font-display text-2xl font-bold tracking-tight">Our team</h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Students of Army Public School Bhopal presenting ErgoVision as part of the Class XII
            Artificial Intelligence curriculum.
          </p>
        </div>
        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {TEAM.map((member, idx) => (
            <div key={member.name} className="border-t border-ink pt-4 space-y-2">
              <div className="font-mono text-xs text-ink-muted">0{idx + 1}.</div>
              <div className="font-display text-lg font-semibold text-ink">{member.name}</div>
              <div className="text-xs font-medium text-accent">{member.role}</div>
              <p className="text-xs text-ink-muted leading-relaxed pt-1">{member.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Academic Details */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 border-t border-rule pt-10">
        <div className="md:col-span-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">Academic project</h2>
        </div>
        <div className="md:col-span-8">
          <dl className="divide-y divide-rule border-t border-b border-rule text-sm">
            {[
              ['Institution', 'Army Public School Bhopal'],
              ['Class', 'XII'],
              ['Subject', 'Artificial Intelligence (417) · CBSE'],
              ['Academic session', '2026–27'],
              ['Project guide', 'Mr Deepak Hardikar'],
              ['Project language', 'English'],
            ].map(([k, v]) => (
              <div key={k} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="text-ink-muted">{k}</dt>
                <dd className="font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Technology Stack */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 border-t border-rule pt-10">
        <div className="md:col-span-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">Technology stack</h2>
        </div>
        <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm">
          <div className="space-y-2">
            <h3 className="font-medium text-ink">Frontend &amp; vision</h3>
            <ul className="space-y-1.5 text-ink-muted">
              <li>React 19, Vite, TypeScript</li>
              <li>Tailwind CSS v4 (Swiss typographic tokens)</li>
              <li>MediaPipe Tasks Vision (PoseLandmarker)</li>
              <li>Recharts for interactive session analytics</li>
              <li>Browser localStorage (numeric stats only)</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="font-medium text-ink">Machine learning pipeline</h3>
            <ul className="space-y-1.5 text-ink-muted">
              <li>Python 3.11, NumPy, Pandas</li>
              <li>TensorFlow / Keras 2.22.1 (v2 MLP, 34 features)</li>
              <li>TensorFlow Lite / LiteRT export (.tflite)</li>
              <li>Scikit-learn (LogReg, RF, GroupKFold)</li>
              <li>Matplotlib (static research plots)</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Guidance */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 border-t border-rule pt-10">
        <div className="md:col-span-4">
          <h2 className="font-display text-2xl font-bold tracking-tight">Acknowledgements</h2>
        </div>
        <div className="md:col-span-8 text-sm text-ink-muted leading-relaxed">
          <p>
            Special thanks to our project guide <strong className="text-ink">Mr Deepak Hardikar</strong>{' '}
            and the Department of Computer Science &amp; AI at{' '}
            <strong className="text-ink">Army Public School Bhopal</strong> for their guidance and
            support throughout the 2026–27 academic session.
          </p>
        </div>
      </section>

      {/* Privacy & SDG shortcuts */}
      <section className="border-t border-rule pt-10 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <button
          onClick={() => onNavigate('sdgs')}
          className="text-left border border-rule bg-paper-card p-6 hover:border-ink transition-colors cursor-pointer space-y-2"
        >
          <div className="font-mono text-xs text-accent">Global impact</div>
          <div className="font-display text-lg font-semibold text-ink">UN SDGs (SDG 3 &amp; SDG 8)</div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Explore how posture awareness connects to health, well-being, and decent desk work.
          </p>
        </button>
        <button
          onClick={() => onNavigate('privacy')}
          className="text-left border border-rule bg-paper-card p-6 hover:border-ink transition-colors cursor-pointer space-y-2"
        >
          <div className="font-mono text-xs text-accent">Transparency</div>
          <div className="font-display text-lg font-semibold text-ink">Privacy Policy</div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Read exactly what ErgoVision stores locally—and confirm zero cookies, forms, or uploads.
          </p>
        </button>
      </section>
    </div>
  );
}
