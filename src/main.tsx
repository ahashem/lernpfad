import '@fontsource-variable/nunito/wght.css';
import '@fontsource-variable/lexend/wght.css';
import '@fontsource/lilita-one/400.css';
import './styles/tokens.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './screens/App/App.tsx';
import { Crash } from './screens/App/Crash.tsx';
import { recall } from './app/hooks.ts';
import { openStore } from './db/index.ts';

await openStore(recall('lp.activeProfile') !== null);
const root = createRoot(document.getElementById('root')!, {
  // React removes the whole page after an error while drawing. Never leave a child with an empty screen.
  onUncaughtError: () => root.render(<Crash />),
});
root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
