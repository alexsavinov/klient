import type { Client } from '@/data';
import { PersonIcon } from '@/shared/ui';

/** Фото клиента, а без фото силуэт. */
export function Avatar({ client, large }: { client: Pick<Client, 'avatar'>; large?: boolean }) {
  const className = large ? 'avatar large' : 'avatar';
  if (client.avatar) return <img className={className} src={client.avatar} alt="" />;
  return (
    <span className={className}>
      <PersonIcon />
    </span>
  );
}
