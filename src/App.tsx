import { Component, useEffect, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { ClientCard } from './screens/ClientCard';
import { ClientEdit } from './screens/ClientEdit';
import { ClientList } from './screens/ClientList';
import { Install } from './screens/Install';
import { PhotoView } from './screens/PhotoView';
import { ProcedureEdit } from './screens/ProcedureEdit';
import { Settings } from './screens/Settings';

const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
export const isInstalled = ('standalone' in navigator && navigator.standalone === true) || matchMedia('(display-mode: standalone)').matches;

class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError = (error: Error) => ({ error });
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="card warn"><b>Не удалось открыть экран</b><p>{this.state.error.message}</p>
      <button className="btn" onClick={() => location.reload()}>Перезапустить</button></div>;
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  // Скобки нужны: в новых браузерах scrollTo возвращает Promise, а React ждёт функцию очистки или ничего.
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return null;
}

export function App() {
  const [skipped, setSkipped] = useState(() => sessionStorage.getItem('peek') === '1');
  if (isIOS && !isInstalled && !skipped) {
    return <Install onSkip={() => { sessionStorage.setItem('peek', '1'); setSkipped(true); }} />;
  }
  return (
    <ErrorBoundary>
      <HashRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<ClientList />} />
          <Route path="/client/:id" element={<ClientCard />} />
          <Route path="/edit/:id" element={<ClientEdit />} />
          <Route path="/proc/:clientId/:id" element={<ProcedureEdit />} />
          <Route path="/photo/:id" element={<PhotoView />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  );
}
