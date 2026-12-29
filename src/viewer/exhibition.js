// Keep the tour independent of frame rate and the WebGL render loop.
export const EXHIBITION_SECONDS = 24;
const HIDE_MS = 3_000;

export function createExhibition({ viewer, container, navigate, setRotation, onEnter, onExit }) {
  const start = document.getElementById('start-exhibition');
  const controls = document.getElementById('exhibition-controls');
  const advance = document.getElementById('exhibition-advance');
  const rotate = document.getElementById('exhibition-rotate');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;
  let fullscreen = false;
  let nextTimer;
  let hideTimer;
  let wakeLock;

  function reveal() {
    if (!active) return;
    viewer.classList.remove('exhibition-idle');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => viewer.classList.add('exhibition-idle'), HIDE_MS);
  }

  function schedule() {
    clearTimeout(nextTimer);
    if (active && !document.hidden && advance.ariaPressed === 'true' && container.dataset.view !== 'loading') {
      nextTimer = setTimeout(() => navigate(1), EXHIBITION_SECONDS * 1000);
    }
  }

  function syncRotation() {
    setRotation(active && !document.hidden && rotate.ariaPressed === 'true' && container.dataset.view === 'interactive');
  }

  function refresh() {
    if (!active) return;
    schedule();
    syncRotation();
  }

  async function keepAwake() {
    if (!navigator.wakeLock || wakeLock || document.hidden || !active) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!active || document.hidden || wakeLock) return lock.release();
      wakeLock = lock;
      lock.addEventListener('release', () => {
        if (wakeLock === lock) wakeLock = null;
      });
    } catch {
      // Power-saving policies may prevent keeping the screen awake.
    }
  }

  function enter() {
    if (active || container.dataset.view !== 'interactive') return;
    active = true;
    advance.ariaPressed = 'true';
    rotate.ariaPressed = String(!motion.matches);
    controls.hidden = false;
    viewer.classList.add('exhibition');
    onEnter();
    controls.focus({ preventScroll: true });
    reveal();
    refresh();
    keepAwake();

    // The same centered layout fills the tab if native fullscreen is unavailable.
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      viewer.requestFullscreen().then(() => {
        if (document.fullscreenElement !== viewer) return;
        if (active) fullscreen = true;
        else document.exitFullscreen().catch(() => {});
      }).catch(() => {});
    }
  }

  function exit() {
    if (!active) return;
    active = false;
    clearTimeout(hideTimer);
    clearTimeout(nextTimer);
    syncRotation();
    wakeLock?.release();
    wakeLock = null;
    if (fullscreen && document.fullscreenElement === viewer) document.exitFullscreen().catch(() => {});
    fullscreen = false;
    viewer.classList.remove('exhibition', 'exhibition-idle');
    controls.hidden = true;
    onExit();
    start.focus({ preventScroll: true });
  }

  start.onclick = enter;
  document.getElementById('exit-exhibition').onclick = exit;
  document.getElementById('exhibition-prev').onclick = () => navigate(-1);
  document.getElementById('exhibition-next').onclick = () => navigate(1);
  advance.onclick = () => {
    advance.ariaPressed = String(advance.ariaPressed !== 'true');
    schedule();
  };
  rotate.onclick = () => {
    rotate.ariaPressed = String(rotate.ariaPressed !== 'true');
    syncRotation();
  };
  motion.addEventListener('change', () => {
    if (active && motion.matches) {
      rotate.ariaPressed = 'false';
      syncRotation();
    }
  });
  document.addEventListener('fullscreenchange', () => {
    if (fullscreen && document.fullscreenElement !== viewer) exit();
  });
  document.addEventListener('visibilitychange', () => {
    refresh();
    keepAwake();
  });
  viewer.addEventListener('pointermove', reveal);
  viewer.addEventListener('pointerdown', reveal);
  controls.addEventListener('focusin', reveal);
  container.addEventListener('pointerdown', () => clearTimeout(nextTimer));
  container.addEventListener('pointerup', schedule);
  container.addEventListener('pointercancel', schedule);
  container.addEventListener('wheel', schedule, { passive: true });

  function handleKey(event) {
    reveal();
    if (event.key === 'Escape' || event.key.toLowerCase() === 'e') {
      event.preventDefault();
      if (!event.repeat) exit();
    }
    if (event.key === 'ArrowLeft') navigate(-1);
    if (event.key === 'ArrowRight') navigate(1);
  }

  return { get active() { return active; }, enter, exit, refresh, handleKey };
}
