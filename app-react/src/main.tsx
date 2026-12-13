import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { monitorarErros } from './services/uso';
import './styles/index.css';
import { App } from './app/App';
import { SessaoProvider } from './app/sessao';
import { ToastsProvider } from './shared/ui/Toasts';
import { DialogoProvider } from './shared/ui/Dialogo';
import { VendasProvider } from './features/assinaturas/Vendas';
import { SemInternet } from './shared/ui/SemInternet';

// erros do app viram eventos de uso (até 3 diferentes por sessão), como no original
monitorarErros();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastsProvider>
      <SemInternet />
      <SessaoProvider>
        {/* o diálogo fica dentro da sessão: o conteúdo dele usa os dados da conta */}
        <VendasProvider>
          <DialogoProvider>
            <App />
          </DialogoProvider>
        </VendasProvider>
      </SessaoProvider>
    </ToastsProvider>
  </StrictMode>,
);

// app instalável: mesmo service worker do original (rede primeiro, cópia sem internet)
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => void navigator.serviceWorker.register('sw.js').catch(() => {}));
