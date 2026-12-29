import React from 'react';
import { createRoot } from 'react-dom/client';
import App, { Overlays } from './App';

createRoot(document.getElementById('root')!).render(<><App /><Overlays /></>);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
