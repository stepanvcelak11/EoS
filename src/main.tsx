import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

import { applyZoom } from './utils/zoom';
import { onSettings } from './utils/settings';

registerSW({ immediate: true });
applyZoom();
window.addEventListener('resize', applyZoom);
onSettings(applyZoom);



ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
