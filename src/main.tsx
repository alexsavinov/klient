import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, isInstalled } from './App';
import { startUpdates } from './update';
import './style.css';

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>);
startUpdates();
if (isInstalled) void navigator.storage?.persist?.();
