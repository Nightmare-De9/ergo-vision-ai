import { PageId } from '../utils/types';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  const go = (id: PageId) => {
    onNavigate(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="no-print border-t border-rule bg-paper">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-sm">
        <div className="md:col-span-5 space-y-3">
          <div className="font-display text-lg font-bold tracking-tight text-ink">ErgoVision</div>
          <p className="text-ink-muted max-w-sm leading-relaxed">
            Posture, with perspective. A student-built computer vision project exploring local,
            privacy-first sitting posture awareness. Educational prototype—not a medical device.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2">
          <div className="text-xs font-medium text-ink-muted mb-3">Sections</div>
          <div className="flex flex-col items-start gap-2">
            <button onClick={() => go('live')} className="hover:text-accent cursor-pointer transition-colors">
              Live Assessment
            </button>
            <button onClick={() => go('dashboard')} className="hover:text-accent cursor-pointer transition-colors">
              Ergonomic Dashboard
            </button>
            <button onClick={() => go('lab')} className="hover:text-accent cursor-pointer transition-colors">
              AI Laboratory
            </button>
            <button onClick={() => go('sdgs')} className="hover:text-accent cursor-pointer transition-colors">
              UN SDGs
            </button>
          </div>
        </div>

        <div className="md:col-span-4 space-y-2">
          <div className="text-xs font-medium text-ink-muted mb-3">Project &amp; Governance</div>
          <div className="flex flex-col items-start gap-2">
            <button onClick={() => go('about')} className="hover:text-accent cursor-pointer transition-colors">
              About &amp; Team
            </button>
            <button onClick={() => go('privacy')} className="hover:text-accent cursor-pointer transition-colors">
              Privacy Policy
            </button>
          </div>
          <p className="text-xs text-ink-muted pt-3 leading-relaxed">
            Army Public School Bhopal · Class XII · Artificial Intelligence (417) · 2026–27
          </p>
        </div>
      </div>

      <div className="border-t border-rule">
        <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-4 flex flex-col sm:flex-row justify-between gap-2 text-xs text-ink-muted">
          <span>Prasidhi Pandey · Bharti Kumari · Vishwajith S — Guide: Mr Deepak Hardikar</span>
          <span>All webcam inference runs locally in your browser.</span>
        </div>
      </div>
    </footer>
  );
}
