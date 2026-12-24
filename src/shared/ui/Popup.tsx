import { type ReactNode, useEffect, useRef } from 'react';
import './popup.css';

interface PopupProps {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Окно поверх экрана. Открыто, пока отрисовано; закрывается нажатием мимо него и клавишей Esc. */
export function Popup({ title, icon, onClose, children }: PopupProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: щелчок по фону дублирует Esc, который dialog обрабатывает сам
    <dialog
      ref={dialog}
      className="popup"
      aria-label={title}
      onClose={onClose}
      // Окно может стоять внутри формы, но ввод в нём не относится к её полям.
      onInput={e => e.stopPropagation()}
      onClick={e => e.target === dialog.current && onClose()}
    >
      <div className="popup-body">
        <h2>
          {icon}
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
