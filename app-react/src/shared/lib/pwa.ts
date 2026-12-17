/** Usa o service worker no build, inclusive na prévia local em localhost. */
export function registrarPwa(): void {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) return;

  const registrar = () => {
    const url = new URL(import.meta.env.BASE_URL + 'sw.js', document.baseURI);
    void navigator.serviceWorker.register(url, { updateViaCache: 'none' }).catch(() => {});
  };

  if (document.readyState === 'complete') registrar();
  else window.addEventListener('load', registrar, { once: true });
}
