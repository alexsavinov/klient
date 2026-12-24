import { useEffect, useState } from 'react';
import { createHashRouter, Navigate, Outlet, RouterProvider, useLocation, useRouteError } from 'react-router';
import { About } from '@/features/about';
import { AutoBackup, Backup, readSignInReply, useDriveState } from '@/features/backup';
import { ClientCard, ClientEdit, ClientList } from '@/features/clients';
import { Install } from '@/features/install';
import { Gallery, MediaView } from '@/features/media';
import { ProcedureEdit, ProcedureView } from '@/features/procedures';
import { isInstalled, isIOS, useUpdateReady } from '@/shared/lib';

/** Общее для всех экранов: прокрутка наверх при переходе и включение новой версии. */
function Layout() {
  const { pathname } = useLocation();
  const updateReady = useUpdateReady();
  const savingBackup = useDriveState().kind === 'working';

  // biome-ignore lint/correctness/useExhaustiveDependencies: прокручиваем именно при смене адреса
  useEffect(() => {
    scrollTo(0, 0);
  }, [pathname]);

  // В списке клиентов терять нечего, поэтому обновляемся сразу, если не идёт копирование. На других экранах о готовой версии скажет TopBar.
  useEffect(() => {
    if (updateReady && pathname === '/' && !savingBackup) location.reload();
  }, [updateReady, pathname, savingBackup]);

  return (
    <>
      <Outlet />
      <AutoBackup active={pathname === '/'} />
    </>
  );
}

function ScreenError() {
  const error = useRouteError();
  return (
    <div className="card warn">
      <b>Не удалось открыть экран</b>
      <p>{error instanceof Error ? error.message : String(error)}</p>
      <button type="button" className="btn" onClick={() => location.reload()}>
        Перезапустить
      </button>
    </div>
  );
}

readSignInReply();
const router = createHashRouter([
  {
    element: <Layout />,
    errorElement: <ScreenError />,
    children: [
      { path: '/', element: <ClientList /> },
      { path: '/client/:id', element: <ClientCard /> },
      { path: '/edit/:id', element: <ClientEdit /> },
      { path: '/gallery/:id', element: <Gallery /> },
      { path: '/media/:id', element: <MediaView /> },
      { path: '/proc/:clientId/new', element: <ProcedureEdit /> },
      { path: '/proc/:clientId/:id', element: <ProcedureView /> },
      { path: '/proc/:clientId/:id/edit', element: <ProcedureEdit /> },
      { path: '/backup', element: <Backup /> },
      { path: '/about', element: <About /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

const SKIP_KEY = 'peek';

export function App() {
  const [skipped, setSkipped] = useState(() => sessionStorage.getItem(SKIP_KEY) === '1');
  const skipInstall = () => {
    sessionStorage.setItem(SKIP_KEY, '1');
    setSkipped(true);
  };
  if (isIOS && !isInstalled && !skipped) return <Install onSkip={skipInstall} />;
  return <RouterProvider router={router} />;
}
