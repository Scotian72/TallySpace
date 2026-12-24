const status = document.getElementById('playtest-status');
const home = new URL('./index.html', location.href);

async function showReadiness() {
  try {
    const game = await caches.match(home);
    if (navigator.serviceWorker.controller && game) {
      status.textContent = 'Ready for offline play';
    }
  } catch {
    status.textContent = 'Offline storage is unavailable in this browser';
  }
}

if ('serviceWorker' in navigator && 'caches' in window) {
  navigator.serviceWorker.addEventListener('controllerchange', showReadiness);
  try {
    await navigator.serviceWorker.register('./service-worker.js');
    await navigator.serviceWorker.ready;
    await showReadiness();
  } catch {
    status.textContent = 'Offline setup failed. Reload while connected to try again.';
  }
} else {
  status.textContent = 'Offline storage is unavailable in this browser';
}
