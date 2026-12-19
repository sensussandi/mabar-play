import { useCallback, useEffect, useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import { ScreenPage } from './pages/ScreenPage';

function getCurrentRoute(): string {
  return window.location.pathname;
}

export function App() {
  const [pathname, setPathname] = useState<string>(() => getCurrentRoute());

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setPathname(window.location.pathname);
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(getCurrentRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  if (pathname.startsWith('/screen')) {
    return <ScreenPage onNavigate={navigate} />;
  }

  if (pathname.startsWith('/play')) {
    return (
      <div className="play-shell">
        <div className="panel-card" style={{ textAlign: 'center' }}>
          <h2>Controller HP</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Menyiapkan gamepad...</p>
        </div>
      </div>
    );
  }

  return <LandingPage onNavigate={navigate} />;
}
