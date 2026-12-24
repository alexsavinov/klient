import { describe, expect, it } from 'vitest';
import { phoneUrl, profileUrl, smsUrl } from '@/shared/lib/links';

describe('profileUrl', () => {
  it.each([
    ['anna.test', 'https://www.instagram.com/anna.test'],
    [' @anna.test ', 'https://www.instagram.com/anna.test'],
    ['instagram.com/anna', 'https://www.instagram.com/anna'],
    ['https://www.instagram.com/anna/?hl=ru', 'https://www.instagram.com/anna/?hl=ru'],
    ['HTTPS://Instagram.com/anna', 'https://www.instagram.com/anna'],
  ])('%s → %s', (value, url) => {
    expect(profileUrl('instagram', value)).toBe(url);
  });

  it('понимает мобильный адрес Facebook и профиль по номеру', () => {
    expect(profileUrl('facebook', 'https://m.facebook.com/profile.php?id=42')).toBe(
      'https://www.facebook.com/profile.php?id=42',
    );
  });

  it.each([
    'javascript:alert(1)',
    'https://evil.example/anna',
    'https://instagram.com.evil.example/anna',
    '//evil.example',
  ])('чужой адрес %s не открывает, а считает ником', value => {
    const url = new URL(profileUrl('instagram', value));
    expect(url.origin).toBe('https://www.instagram.com');
  });
});

it('в ссылках для звонка и SMS остаются только плюс и цифры', () => {
  expect(phoneUrl('+380 (50) 123-45-67')).toBe('tel:+380501234567');
  expect(smsUrl('+380 (50) 123-45-67')).toBe('sms:+380501234567');
});
