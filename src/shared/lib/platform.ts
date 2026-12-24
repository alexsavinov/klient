export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

/** true, если приложение запущено с экрана «Домой», а не во вкладке браузера. */
export const isInstalled =
  ('standalone' in navigator && navigator.standalone === true) || matchMedia('(display-mode: standalone)').matches;
