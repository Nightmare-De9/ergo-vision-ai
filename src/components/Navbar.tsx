import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PageId } from '../utils/types';

interface NavbarProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_LINKS: Array<{ id: PageId; label: string }> = [
  { id: 'landing', label: 'Overview' },
  { id: 'live', label: 'Live' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'lab', label: 'AI Lab' },
  { id: 'sdgs', label: 'SDGs' },
  { id: 'about', label: 'About' },
];

export default function Navbar({ page, onNavigate }: NavbarProps) {
  const [open, setOpen] = useState(false);

  const go = (id: PageId) => {
    onNavigate(id);
    setOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-rule">
      <div className="max-w-[1280px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-8">
        <button
          onClick={() => go('landing')}
          className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          ErgoVision
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted">
          {NAV_LINKS.map((item) => {
            const active = page === item.id || (page === 'report' && item.id === 'dashboard');
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors border-b ${
                  active
                    ? 'text-ink border-accent'
                    : 'border-transparent hover:text-ink hover:border-ink/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => go('live')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium bg-ink text-paper hover:bg-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Session
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2 text-ink cursor-pointer"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-rule bg-paper px-5 py-4 space-y-1">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={`block w-full text-left py-2.5 text-sm font-medium border-b border-rule/60 last:border-b-0 ${
                page === item.id ? 'text-accent' : 'text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => go('live')}
            className="mt-3 w-full py-3 text-sm font-medium bg-ink text-paper text-center"
          >
            Start Session
          </button>
        </div>
      )}
    </header>
  );
}
