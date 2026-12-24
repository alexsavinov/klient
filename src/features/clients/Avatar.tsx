import { type Client, fullName } from '@/data';
import { PersonIcon } from '@/shared/ui';

type AvatarProps = { client: Pick<Client, 'name' | 'surname' | 'avatar'>; large?: boolean };

/** Фото клиента, без фото инициалы, а у нового клиента силуэт. */
export function Avatar({ client, large }: AvatarProps) {
  const className = large ? 'avatar large' : 'avatar';
  if (client.avatar) return <img className={className} src={client.avatar} alt="" />;
  const initials = fullName(client)
    .split(/\s+/)
    .slice(0, 2)
    .map(word => [...word][0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <span className={className} aria-hidden="true">
      {initials || <PersonIcon />}
    </span>
  );
}
