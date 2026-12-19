/** Запуск кода миссии в воркере: бесконечный цикл обрывается, страница не зависает. */

export function runMission(mission, code) {
  return new Promise((resolve) => {
    const fail = (error) => resolve({
      ok: false,
      victory: false,
      error,
      frames: [],
      log: [],
    });

    let worker;
    try {
      worker = new Worker(new URL('./codeEngine.js', import.meta.url), { type: 'module' });
    } catch {
      fail('Полигон не запустился в этом окне.');
      return;
    }

    const nonce = Math.random().toString(36).slice(2);
    const timer = setTimeout(() => {
      worker.terminate();
      fail('Код выполняется слишком долго. Проверь, нет ли бесконечного цикла.');
    }, 1000);

    worker.onmessage = (event) => {
      if (!event.data || event.data.nonce !== nonce) return;
      clearTimeout(timer);
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = (event) => {
      clearTimeout(timer);
      worker.terminate();
      fail(event.message || 'Ошибка полигона.');
    };
    worker.postMessage({ mission, code: String(code ?? ''), nonce });
  });
}
