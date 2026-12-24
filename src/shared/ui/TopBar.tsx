import { ChevronLeft, Menu as MenuIcon } from 'lucide-react';
import { useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useUpdateReady } from '@/shared/lib';
import { Menu } from './Menu';
import './topbar.css';

/** Шапка экрана: назад, заголовок по центру, меню. */
export function TopBar({ title, back, replace }: { title: string; back?: string; replace?: boolean }) {
  const menu = useRef<HTMLDialogElement>(null);
  const updateReady = useUpdateReady();
  const isList = useLocation().pathname === '/';
  // Фокус на самом меню, иначе Safari сразу обводит рамкой крестик.
  const openMenu = () => {
    menu.current?.showModal();
    menu.current?.focus();
  };
  return (
    <>
      <header className="topbar">
        {back ? (
          <Link className="icon-btn" to={back} replace={replace} aria-label="Назад">
            <ChevronLeft size={28} />
          </Link>
        ) : (
          <span className="icon-btn" />
        )}
        <h1>{title}</h1>
        <button type="button" className="icon-btn accent" aria-label="Меню" onClick={openMenu}>
          <MenuIcon size={30} strokeWidth={2.6} />
        </button>
      </header>
      <Menu ref={menu} />
      {updateReady && !isList && (
        <output className="card warn">Новая версия готова. Включится, когда вернётесь к списку клиентов.</output>
      )}
    </>
  );
}
