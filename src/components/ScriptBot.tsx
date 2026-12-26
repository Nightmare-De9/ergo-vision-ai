import { useState } from 'react';
import { ArrowLeft, Compass, X } from 'lucide-react';
import { PageId } from '../utils/types';

interface ScriptBotProps {
  onNavigate: (page: PageId) => void;
}

interface BotNode {
  title: string;
  body: string[];
  actions?: Array<{ label: string; target?: string; page?: PageId }>;
}

const SCRIPT_TREE: Record<string, BotNode> = {
  home: {
    title: 'ErgoVision Guide',
    body: ['Pick any topic below to explore how ErgoVision works.'],
    actions: [
      { label: 'How does the AI work?', target: 'ai' },
      { label: 'Good vs. bad posture & fixes', target: 'fixes' },
      { label: 'Who made ErgoVision?', target: 'team' },
      { label: 'Model & real accuracy', target: 'data' },
      { label: 'Privacy, cookies & camera data', target: 'privacy' },
      { label: 'SDGs & social impact', target: 'sdgs' },
      { label: 'Common FAQs & troubleshooting', target: 'faq' },
    ],
  },
  ai: {
    title: 'How the AI Works',
    body: [
      '1. MediaPipe Pose detects 33 body landmarks locally in your browser from the live webcam stream.',
      '2. We keep 7 upper-body landmarks (nose, ears, shoulders, hips), center on the hip midpoint, scale by torso length, and compute 13 ergonomic angles/ratios = 34 total features.',
      '3. Our own TensorFlow/Keras MLP (96 → 48 → 24 → 5 softmax, trained with mirror + Gaussian noise augmentation) classifies Upright, Forward lean, Backward lean, Left lean, or Right lean.',
      '4. An exponential moving average smoother with 6-frame hysteresis removes flickering before showing a Good/Bad verdict and fixes.',
    ],
    actions: [
      { label: 'Open AI Laboratory', page: 'lab' },
      { label: 'Why 34 features instead of 132?', target: 'why34' },
    ],
  },
  why34: {
    title: 'Why 7 upper-body joints (34 features)?',
    body: [
      'An older prototype used raw 33-landmark vectors (132 values) including wrists, knees, and ankles. On a desk webcam, legs and hands are often hidden under the desk, which creates noise.',
      'Focusing on 7 core upper-body joints plus 13 biomechanical angles (sagittal/lateral lean, head pitch, shoulder roll/yaw, neck-torso alignment) makes predictions cleaner, faster, and more interpretable.',
    ],
    actions: [{ label: 'Open AI Laboratory', page: 'lab' }],
  },
  fixes: {
    title: 'Good vs. Bad Posture & Fixes',
    body: [
      'Good posture (Upright + balanced shoulders): Keep feet flat, shoulders relaxed, and shift gently every 20–30 minutes.',
      'Forward lean: Sit back into the backrest, raise your screen closer to eye level, and bring your keyboard closer.',
      'Backward lean: Tighten chair recline and slide closer to the desk so you do not crane your neck forward.',
      'Left / Right lean: Center your monitor in front of your chair and match both armrest heights.',
      'Forward head shift: Gently tuck your chin back and increase text zoom instead of leaning in.',
    ],
    actions: [{ label: 'Try Live Assessment', page: 'live' }],
  },
  team: {
    title: 'Who Made ErgoVision?',
    body: [
      'ErgoVision was created as a Class XII Artificial Intelligence (417) project for the 2026–27 academic session at Army Public School Bhopal.',
      'Prasidhi Pandey — Group Leader & Media Lead.',
      'Bharti Kumari — Research & Testing Lead.',
      'Vishwajith S — AI & Data Specialist.',
      'Project guide: Mr Deepak Hardikar.',
    ],
    actions: [{ label: 'Open About page', page: 'about' }],
  },
  data: {
    title: 'Model & Verified Accuracy',
    body: [
      'Trained on 4,794 verified labeled sitting posture frames across 13 participants using strict subject-independent splits (zero person overlap).',
      'Our v2 MLP achieves 98.33% test accuracy (0.9823 macro F1) on Subjects 12 & 13, 97.89% validation accuracy, and 94.63% under added 2 cm pose jitter.',
      '5-fold GroupKFold CV across all 13 subjects: 97.78% ± 0.50%.',
    ],
    actions: [{ label: 'Inspect metrics in AI Lab', page: 'lab' }],
  },
  privacy: {
    title: 'Privacy, Cookies & Data',
    body: [
      'Camera stays off until you click Start Session. All frames stay inside your browser RAM and are never recorded or uploaded.',
      'Forms: None. Analytics/trackers: None. Cookies: None.',
      'Only numeric session summaries (class counts, lean angles, duration) are saved locally in localStorage when you click Stop & Save Report. You can delete them anytime.',
    ],
    actions: [
      { label: 'Read full Privacy Policy', page: 'privacy' },
      { label: 'Go to Dashboard', page: 'dashboard' },
    ],
  },
  sdgs: {
    title: 'UN SDGs Alignment',
    body: [
      'Primary: SDG 3 (Good Health and Well-Being) — encouraging everyday posture awareness and movement breaks.',
      'Primary: SDG 8 (Decent Work and Economic Growth) — helping students and desk workers build safer, more comfortable workspaces without surveillance.',
      'Supporting: SDG 9 (Lightweight innovation) and SDG 12 (Low-energy local inference).',
    ],
    actions: [{ label: 'Open SDGs page', page: 'sdgs' }],
  },
  faq: {
    title: 'Common FAQs',
    body: [
      'Is ErgoVision a medical tool? No—it is an educational posture-awareness project, not a clinical diagnosis.',
      'Camera denied or blank? Allow camera access in your browser site settings, ensure no other app holds the webcam, and click Start Session.',
      'Why does it say Partial or Low visibility? Move slightly back so both shoulders fit in frame and face soft front lighting.',
      'Can I export my report without images? Yes—JSON, CSV, and printable PDF reports contain numeric stats only.',
    ],
    actions: [
      { label: 'Open Live Assessment', page: 'live' },
      { label: 'Read Privacy Policy', page: 'privacy' },
    ],
  },
};

export default function ScriptBot({ onNavigate }: ScriptBotProps) {
  const [open, setOpen] = useState(false);
  const [nodeKey, setNodeKey] = useState<string>('home');
  const [trail, setTrail] = useState<string[]>([]);

  const current = SCRIPT_TREE[nodeKey] ?? SCRIPT_TREE.home;

  const visit = (nextKey: string) => {
    setTrail((prev) => [...prev, nodeKey]);
    setNodeKey(nextKey);
  };

  const back = () => {
    const copy = [...trail];
    const prev = copy.pop() ?? 'home';
    setTrail(copy);
    setNodeKey(prev);
  };

  const goPage = (page: PageId) => {
    onNavigate(page);
    setOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50">
      {open && (
        <div
          className="mb-3 w-[340px] max-w-[calc(100vw-2.5rem)] border border-ink bg-paper shadow-lg"
          role="dialog"
          aria-label="ErgoVision guide"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-rule bg-paper-card">
            <div className="flex items-center gap-2">
              {nodeKey !== 'home' && (
                <button
                  onClick={back}
                  className="p-1 text-ink-muted hover:text-ink cursor-pointer"
                  aria-label="Go back"
                >
                  <ArrowLeft size={15} />
                </button>
              )}
              <span className="font-display text-sm font-semibold text-ink">
                {current.title}
              </span>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 text-ink-muted hover:text-ink cursor-pointer"
              aria-label="Close guide"
            >
              <X size={16} />
            </button>
          </div>

          <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
            {current.body.map((para, i) => (
              <p key={i} className="text-xs text-ink-muted leading-relaxed">
                {para}
              </p>
            ))}

            <div className="pt-2 space-y-1.5 border-t border-rule">
              {current.actions?.map((act) => (
                <button
                  key={act.label}
                  onClick={() => (act.page ? goPage(act.page) : visit(act.target!))}
                  className="w-full text-left px-3 py-2 text-xs font-medium border border-rule bg-paper-card text-ink hover:border-ink hover:bg-ink hover:text-paper transition-colors cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
              {nodeKey !== 'home' && (
                <button
                  onClick={() => {
                    setTrail([]);
                    setNodeKey('home');
                  }}
                  className="w-full text-left px-3 py-1.5 text-xs text-ink-muted hover:text-accent cursor-pointer"
                >
                  All topics
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-ink text-paper border border-ink hover:bg-accent hover:border-accent transition-colors cursor-pointer shadow-sm"
          aria-expanded={open}
        >
          <Compass size={15} />
          {open ? 'Close Guide' : 'Guide'}
        </button>
      </div>
    </div>
  );
}
