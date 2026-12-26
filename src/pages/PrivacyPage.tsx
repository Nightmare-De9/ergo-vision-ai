import { clearAllSessions } from '../utils/storage';

interface PrivacyPageProps {
  onDataCleared: () => void;
}

export default function PrivacyPage({ onDataCleared }: PrivacyPageProps) {
  const handleWipe = () => {
    clearAllSessions();
    onDataCleared();
  };

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-12">
      <header className="space-y-4 pb-8 border-b border-rule">
        <p className="text-xs font-mono text-accent">Privacy Policy</p>
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
          What ErgoVision collects—and what it never touches.
        </h1>
        <p className="text-sm font-mono text-ink-muted">
          Effective: Academic Session 2026–27 · Local-only architecture · Army Public School Bhopal
        </p>
      </header>

      {/* Clear summary matrix */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">01. Data collection summary</h2>
        <div className="border border-rule bg-paper-card overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-ink text-xs font-mono text-ink-muted text-left">
                <th className="p-3.5 font-medium">Category</th>
                <th className="p-3.5 font-medium">Collected?</th>
                <th className="p-3.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              <tr>
                <td className="p-3.5 font-medium text-ink">Webcam video / images</td>
                <td className="p-3.5 font-mono text-xs text-ok">Never stored or sent</td>
                <td className="p-3.5 text-ink-muted">
                  Processed temporarily in browser RAM after you click Start Session. Zero frames
                  are recorded, cached, uploaded, or exported.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 font-medium text-ink">Forms &amp; personal info</td>
                <td className="p-3.5 font-mono text-xs text-ok">None</td>
                <td className="p-3.5 text-ink-muted">
                  No sign-up, login, email address, phone number, name field, or contact form exists
                  in this application.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 font-medium text-ink">Analytics &amp; telemetry</td>
                <td className="p-3.5 font-mono text-xs text-ok">None</td>
                <td className="p-3.5 text-ink-muted">
                  No Google Analytics, advertising pixels, crash-reporting beacons, or third-party
                  usage trackers are installed.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 font-medium text-ink">Cookies</td>
                <td className="p-3.5 font-mono text-xs text-ok">None</td>
                <td className="p-3.5 text-ink-muted">
                  ErgoVision sets zero first-party or third-party tracking cookies.
                </td>
              </tr>
              <tr>
                <td className="p-3.5 font-medium text-ink">Browser localStorage</td>
                <td className="p-3.5 font-mono text-xs text-ink">Local only</td>
                <td className="p-3.5 text-ink-muted">
                  When you click Stop &amp; Save Report, numeric session summaries (timestamps,
                  duration, class counts, lean angles, confidence, visibility) are saved under{' '}
                  <span className="font-mono text-xs">ergovision_sessions_v1</span> on your own
                  device (max 40 sessions).
                </td>
              </tr>
              <tr>
                <td className="p-3.5 font-medium text-ink">Audio / microphone</td>
                <td className="p-3.5 font-mono text-xs text-ok">Never requested</td>
                <td className="p-3.5 text-ink-muted">
                  Media requests explicitly specify <span className="font-mono text-xs">audio: false</span>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3 border-t border-rule pt-8 text-sm text-ink-muted leading-relaxed">
        <h2 className="font-display text-xl font-semibold text-ink">02. Camera permission &amp; control</h2>
        <p>
          Your webcam never activates on page load. The browser permission prompt appears only
          after you explicitly click <strong>Start Session</strong>. You can pause or stop tracking
          at any time, and stopping immediately releases the camera hardware track. On shared
          devices, always stop your session and clear saved history before leaving.
        </p>
      </section>

      <section className="space-y-3 border-t border-rule pt-8 text-sm text-ink-muted leading-relaxed">
        <h2 className="font-display text-xl font-semibold text-ink">03. Exports &amp; third-party static files</h2>
        <p>
          JSON and CSV exports contain numeric observations and posture summaries only—never video
          or images. Printable PDF reports are rendered locally via your browser&rsquo;s print dialog.
        </p>
        <p>
          When you start a live session, your browser fetches two read-only static MediaPipe files
          from <span className="font-mono text-xs text-ink">cdn.jsdelivr.net</span> and{' '}
          <span className="font-mono text-xs text-ink">storage.googleapis.com</span>, plus font
          stylesheets from Google Fonts. No posture data, camera images, or session records are
          transmitted to those hosts.
        </p>
      </section>

      <section className="space-y-3 border-t border-rule pt-8 text-sm text-ink-muted leading-relaxed">
        <h2 className="font-display text-xl font-semibold text-ink">04. No biometric identification or medical claims</h2>
        <p>
          ErgoVision performs geometric sitting-posture classification only. It does not perform
          facial recognition, identity matching, emotion detection, or clinical diagnosis. It is an
          educational Class XII Artificial Intelligence prototype.
        </p>
      </section>

      <section className="border-t border-rule pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 text-sm">
          <div className="font-medium text-ink">Manage your local data</div>
          <p className="text-ink-muted text-xs">
            Remove all saved numeric session records from this browser immediately.
          </p>
        </div>
        <button
          onClick={handleWipe}
          className="px-5 py-2.5 text-xs font-medium border border-bad text-bad hover:bg-bad hover:text-paper transition-colors cursor-pointer shrink-0"
        >
          Clear saved local sessions
        </button>
      </section>
    </div>
  );
}
