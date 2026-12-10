import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/treino/index.css';
import { AppTreino } from './App';
import { SessaoTreinoProvider } from './sessao';
import { ToastsProvider } from '../../shared/ui/Toasts';
import { SemInternet } from '../../shared/ui/SemInternet';
import { DialogoProvider } from '../../shared/ui/Dialogo';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastsProvider>
      <SemInternet />
      <SessaoTreinoProvider>
        <DialogoProvider>
          <AppTreino />
        </DialogoProvider>
      </SessaoTreinoProvider>
    </ToastsProvider>
  </StrictMode>,
);

// app instalável: mesmo service worker do original (rede primeiro, cópia sem internet)
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => void navigator.serviceWorker.register('sw.js').catch(() => {}));
