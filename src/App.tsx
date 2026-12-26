import { useEffect, useState } from 'react';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ScriptBot from './components/ScriptBot';
import AboutPage from './pages/AboutPage';
import AiLabPage from './pages/AiLabPage';
import DashboardPage from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';
import LiveAssessmentPage from './pages/LiveAssessmentPage';
import NotFoundPage from './pages/NotFoundPage';
import PrivacyPage from './pages/PrivacyPage';
import ReportPage from './pages/ReportPage';
import SdgsPage from './pages/SdgsPage';
import { clearAllSessions, deleteSession, loadSessions, saveSession } from './utils/storage';
import { PageId, SessionRecord } from './utils/types';

const PATH_TO_PAGE: Record<string, PageId> = {
  '/': 'landing',
  '/index.html': 'landing',
  '/overview': 'landing',
  '/live': 'live',
  '/dashboard': 'dashboard',
  '/report': 'report',
  '/lab': 'lab',
  '/ai-lab': 'lab',
  '/sdgs': 'sdgs',
  '/privacy': 'privacy',
  '/about': 'about',
};

const PAGE_TO_PATH: Record<PageId, string> = {
  landing: '/',
  live: '/live',
  dashboard: '/dashboard',
  report: '/report',
  lab: '/lab',
  sdgs: '/sdgs',
  privacy: '/privacy',
  about: '/about',
  notfound: '/404',
};

function resolvePageFromUrl(): PageId {
  const raw = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_PAGE[raw] ?? 'notfound';
}

export default function App() {
  const [page, setPage] = useState<PageId>(() => resolvePageFromUrl());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions());
  const [reportSession, setReportSession] = useState<SessionRecord | null>(null);

  useEffect(() => {
    const onPopState = () => setPage(resolvePageFromUrl());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (next: PageId) => {
    setPage(next);
    const targetPath = PAGE_TO_PATH[next] ?? '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSessionSaved = (record: SessionRecord) => {
    const updated = saveSession(record);
    setSessions(updated);
    setReportSession(record);
    navigate('report');
  };

  const handleDeleteSession = (id: string) => {
    const updated = deleteSession(id);
    setSessions(updated);
    if (reportSession?.id === id) setReportSession(null);
  };

  const handleClearAll = () => {
    clearAllSessions();
    setSessions([]);
    setReportSession(null);
  };

  const handleSelectReport = (s: SessionRecord) => {
    setReportSession(s);
    navigate('report');
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Navbar page={page} onNavigate={navigate} />

      <main className="flex-1">
        {page === 'landing' && <LandingPage onNavigate={navigate} />}
        {page === 'live' && <LiveAssessmentPage onSessionSaved={handleSessionSaved} />}
        {page === 'dashboard' && (
          <DashboardPage
            sessions={sessions}
            onSelectReport={handleSelectReport}
            onDeleteSession={handleDeleteSession}
            onClearAll={handleClearAll}
            onNavigate={navigate}
          />
        )}
        {page === 'report' && <ReportPage session={reportSession} onNavigate={navigate} />}
        {page === 'lab' && <AiLabPage />}
        {page === 'sdgs' && <SdgsPage />}
        {page === 'privacy' && <PrivacyPage onDataCleared={handleClearAll} />}
        {page === 'about' && <AboutPage onNavigate={navigate} />}
        {page === 'notfound' && <NotFoundPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />
      <ScriptBot onNavigate={navigate} />
    </div>
  );
}
