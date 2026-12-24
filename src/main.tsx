// Общие стили первыми: стили компонентов должны идти после них.
import './shared/styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { isInstalled, startUpdates } from '@/shared/lib';
import { App } from './app/App';

const root = document.getElementById('app');
if (!root) throw new Error('В index.html нет элемента #app');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

startUpdates();
// Просим браузер не удалять данные, когда на телефоне заканчивается место.
if (isInstalled) void navigator.storage?.persist?.();
