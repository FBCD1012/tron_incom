import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import VConsole from 'vconsole';

// Protect window.tron from read-only getter conflict with TronLink extension
(function() {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'tron');
    if (descriptor && descriptor.get && !descriptor.set) {
      let _tronValue = descriptor.get();
      Object.defineProperty(window, 'tron', {
        get: function() { return _tronValue; },
        set: function(v) { _tronValue = v; },
        configurable: true,
        enumerable: true
      });
    }
  } catch (e) {
    console.warn('[tron-protect] failed:', e);
  }
})();

if (/android|iphone|ipad|ipod/i.test(navigator.userAgent) || window.location.search.includes('debug=1')) {
  new VConsole();
}

// Only log errors to console - avoid any DOM manipulation
window.addEventListener('error', (event) => {
  if (event.filename && event.filename.includes('chrome-extension://')) return;
  console.error('[Global Error]', event.message, 'at', event.filename, ':', event.lineno);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Rejection]', event.reason);
});

createRoot(document.getElementById('root')!).render(<App />)
