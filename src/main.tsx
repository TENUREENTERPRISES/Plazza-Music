import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { PlazzaDataProvider } from './context/PlazzaDataContext';
import { initCapgoUpdater } from './lib/capgoUpdater';
import App from './App';

initCapgoUpdater();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PlazzaDataProvider>
      <App />
    </PlazzaDataProvider>
  </StrictMode>,
);
