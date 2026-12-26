import { ArrowRight } from 'lucide-react';
import { PageId } from '../utils/types';

interface NotFoundPageProps {
  onNavigate: (page: PageId) => void;
}

export default function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-10 py-24 md:py-32">
      <div className="border-t-2 border-ink pt-8 space-y-6">
        <p className="text-xs font-mono text-accent">Error 404</p>
        <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tight leading-[1.06] text-ink">
          404, not found, sit straight and Viz Says hi!!
        </h1>
        <p className="text-sm md:text-base text-ink-muted max-w-lg leading-relaxed">
          That page does not exist—but your shoulders could probably use a quick reset while you
          head back.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            onClick={() => onNavigate('landing')}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-ink text-paper hover:bg-accent transition-colors cursor-pointer"
          >
            Back to Overview
            <ArrowRight size={15} />
          </button>
          <button
            onClick={() => onNavigate('live')}
            className="px-5 py-3 text-sm font-medium border border-rule text-ink hover:border-ink transition-colors cursor-pointer"
          >
            Open Live Assessment
          </button>
        </div>
      </div>
    </div>
  );
}
