export function esperar(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Consulta cancelada.", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", cancelar);
      resolve();
    }, ms);
    const cancelar = () => {
      clearTimeout(timer);
      reject(new DOMException("Consulta cancelada.", "AbortError"));
    };
    signal?.addEventListener("abort", cancelar, { once: true });
  });
}
