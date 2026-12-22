import '@fontsource-variable/nunito/wght.css';
import '@fontsource-variable/lexend/wght.css';
import '@fontsource/lilita-one/400.css';
import './styles/tokens.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './screens/App/App.tsx';
import { openStore } from './db/index.ts';

await openStore();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
