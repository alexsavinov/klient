import { X } from 'lucide-react';
import type { RefObject } from 'react';
import { Link } from 'react-router';
import { VERSION } from '@/shared/lib';

const ITEMS = [
  { to: '/', label: 'Главная страница' },
  { to: '/backup', label: 'Резервная копия' },
  { to: '/about', label: 'О нас' },
];

export function Menu({ ref }: { ref: RefObject<HTMLDialogElement | null> }) {
  const close = () => ref.current?.close();
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: щелчок по фону дублирует Esc, который dialog обрабатывает сам
    <dialog
      ref={ref}
      tabIndex={-1}
      className="menu"
      aria-label="Меню"
      onClick={e => e.target === ref.current && close()}
    >
      <div className="topbar">
        <span className="icon-btn" />
        <h2>Меню</h2>
        <button type="button" className="icon-btn accent" aria-label="Закрыть меню" onClick={close}>
          <X size={30} strokeWidth={2.6} />
        </button>
      </div>
      <nav>
        {ITEMS.map(item => (
          <Link key={item.to} to={item.to} onClick={close}>
            {item.label}
          </Link>
        ))}
      </nav>
      <p className="version">Версия {VERSION}</p>
    </dialog>
  );
}
