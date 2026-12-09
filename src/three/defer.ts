// 3B oynatıcıyı geç başlatma: sayfa önce çizilir, Three.js işi tarayıcı boşta kalınca başlar.
// Bu dosya Three.js içe aktarmaz; ilk paket hafif kalır.

/** El yakına gelince (görünür alan + pay) ve tarayıcı boştayken fn çalışır. İptal işlevi döner. */
export function whenNearAndIdle(el: Element, fn: () => void, margin = "300px"): () => void {
  let idleId = 0, done = false;
  const idle = (cb: () => void) =>
    typeof requestIdleCallback === "function" ? requestIdleCallback(cb, { timeout: 1200 }) : globalThis.setTimeout(cb, 200) as unknown as number;
  const run = () => { if (!done) { done = true; fn(); } };
  const io = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(([en]) => { if (en?.isIntersecting) { io?.disconnect(); idleId = idle(run); } }, { rootMargin: margin })
    : null;
  if (io) io.observe(el); else idleId = idle(run);
  return () => {
    done = true;
    io?.disconnect();
    if (typeof cancelIdleCallback === "function") cancelIdleCallback(idleId); else clearTimeout(idleId);
  };
}
