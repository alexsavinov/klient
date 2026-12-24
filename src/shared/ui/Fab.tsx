import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import './fab.css';

interface FabProps {
  label: string;
  Icon: LucideIcon;
  /** Куда ведёт. Если не указано, это кнопка отправки формы. */
  to?: string;
  showLabel?: boolean;
  pale?: boolean;
  disabled?: boolean;
}

/** Главное действие экрана: круглая кнопка внизу по центру. */
export function Fab({ label, Icon, to, showLabel, pale, disabled }: FabProps) {
  const icon = <Icon size={34} strokeWidth={3} />;
  const className = pale ? 'fab-btn pale' : 'fab-btn';
  return (
    <div className={showLabel ? 'fab labeled' : 'fab'}>
      {showLabel && <span aria-hidden="true">{label}</span>}
      {to ? (
        <Link className={className} to={to} aria-label={label}>
          {icon}
        </Link>
      ) : (
        <button type="submit" className={className} aria-label={label} disabled={disabled}>
          {icon}
        </button>
      )}
    </div>
  );
}
