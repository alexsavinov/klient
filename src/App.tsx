import { Component, useEffect, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { ClientCard } from './screens/ClientCard';
import { ClientEdit } from './screens/ClientEdit';
import { ClientList } from './screens/ClientList';
import { Gallery } from './screens/Gallery';
import { Install } from './screens/Install';
import { MediaView } from './screens/MediaView';
import { ProcedureEdit } from './screens/ProcedureEdit';
import { ProcedureView } from './screens/ProcedureView';
import { Settings } from './screens/Settings';
import { useUpdateReady } from './update';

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

/** В списке клиентов терять нечего, поэтому обновляемся сразу. На других экранах ждём возврата к списку. */
function Updater() {
  const ready = useUpdateReady();
  const isList = useLocation().pathname === '/';
  useEffect(() => { if (ready && isList) location.reload(); }, [ready, isList]);
  return ready && !isList ? <div className="card warn" role="status">Новая версия готова. Включится, когда вернётесь к списку клиентов.</div> : null;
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
        <Updater />
        <Routes>
          <Route path="/" element={<ClientList />} />
          <Route path="/client/:id" element={<ClientCard />} />
          <Route path="/edit/:id" element={<ClientEdit />} />
          <Route path="/gallery/:id" element={<Gallery />} />
          <Route path="/media/:id" element={<MediaView />} />
          <Route path="/proc/:clientId/new" element={<ProcedureEdit />} />
          <Route path="/proc/:clientId/:id" element={<ProcedureView />} />
          <Route path="/proc/:clientId/:id/edit" element={<ProcedureEdit />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  );
}
