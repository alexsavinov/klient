import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, isInstalled } from './App';
import './style.css';

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>);
if (isInstalled) void navigator.storage?.persist?.();
