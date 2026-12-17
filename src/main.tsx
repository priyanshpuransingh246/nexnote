import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker so the embedded e-book works 100% offline on Android & desktop
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(<App />);
