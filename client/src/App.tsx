import { useCallback, useEffect, useState } from 'react';
import { CatalogPage } from './pages/CatalogPage';
import { LandingPage } from './pages/LandingPage';
import { PlayPage } from './pages/PlayPage';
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

  if (pathname.startsWith('/catalog') || pathname.startsWith('/play-catalog')) {
    return <CatalogPage onNavigate={navigate} />;
  }

  if (pathname.startsWith('/play')) {
    return <PlayPage onNavigate={navigate} />;
  }

  return <LandingPage onNavigate={navigate} />;
}
