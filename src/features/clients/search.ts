import { type Client, fullName } from '@/data';

const onlyDigits = (text: string) => text.replace(/\D/g, '');
const looksLikePhone = (text: string) => /^[\d\s()+-]*\d[\d\s()+-]*$/.test(text);

/** Ищет по имени и фамилии, а если введён номер, то и по телефону, как бы ни были расставлены пробелы и скобки. */
export function searchClients(clients: Client[], query: string): Client[] {
  const text = query.trim().toLowerCase();
  const digits = looksLikePhone(text) ? onlyDigits(text) : '';
  return clients.filter(
    c => fullName(c).toLowerCase().includes(text) || (digits !== '' && onlyDigits(c.phone).includes(digits)),
  );
}
