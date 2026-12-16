import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { monitorarErros } from '../../services/uso';
import '../../styles/treino/index.css';
import { AppTreino, VendasTreino } from './App';
import { SessaoTreinoProvider } from './sessao';
import { ToastsProvider } from '../../shared/ui/Toasts';
import { SemInternet } from '../../shared/ui/SemInternet';
import { DialogoProvider } from '../../shared/ui/Dialogo';

// erros do app viram eventos de uso (até 3 diferentes por sessão), como no original
monitorarErros();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastsProvider>
      <SemInternet />
      <SessaoTreinoProvider>
        <VendasTreino>
          <DialogoProvider>
            <AppTreino />
          </DialogoProvider>
        </VendasTreino>
      </SessaoTreinoProvider>
    </ToastsProvider>
  </StrictMode>,
);

// app instalável: mesmo service worker do original (rede primeiro, cópia sem internet)
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => void navigator.serviceWorker.register('sw.js').catch(() => {}));
