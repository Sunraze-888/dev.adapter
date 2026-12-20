const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const video = document.querySelector('#backdrop');

// Stacked rings form a solid rim even when both faces turn edge-on.
for (const coin of document.querySelectorAll('.coin')) {
  for (let z = -5.5; z <= 5.5; z += .5) {
    const ring = document.createElement('div');
    ring.className = 'edge';
    ring.style.transform = `translateZ(${z}px)`;
    coin.append(ring);
  }
}
function rotate(enabled) {
  document.body.classList.toggle('spinning', enabled);
  motion.classList.toggle('playing', enabled);
  motion.setAttribute('aria-label', enabled ? 'Pause animations' : 'Play animations');
  if (enabled) video.play().catch(() => {});
  else video.pause();
}
rotate(!reduced.matches);
motion.onclick = () => rotate(!motion.classList.contains('playing'));
reduced.onchange = () => rotate(!reduced.matches);

function route() {
  const active = location.hash === '#projects' ? '#projects' : '#profile';
  for (const link of document.querySelectorAll('nav a')) {
    const selected = link.hash === active;
    document.querySelector(link.hash).hidden = !selected;
    if (selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', route);
route();

const copyStatus = document.querySelector('#copy-status');
let statusTimer;
document.querySelector('#copy-discord').onclick = async () => {
  const name = document.querySelector('#discord-name');
  try {
    await navigator.clipboard.writeText(name.textContent);
    copyStatus.textContent = 'Username copied';
  } catch {
    window.getSelection().selectAllChildren(name);
    copyStatus.textContent = 'Select Copy to copy the username';
  }
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { copyStatus.textContent = ''; }, 2500);
};

const tap = document.querySelector('#tap');
function positionTap() {
  if (tap.hidden) return;
  const size = tap.offsetWidth;
  const pad = 12;
  const right = document.documentElement.clientWidth - size - pad;
  const bottom = innerHeight - size - pad;
  const blocked = [...document.querySelectorAll('nav, section:not([hidden]) > *, footer')]
    .map(el => el.getBoundingClientRect());
  const free = (x, y) => blocked.every(r =>
    x + size + pad < r.left || x > r.right + pad ||
    y + size + pad < r.top || y > r.bottom + pad);
  const spots = [];
  for (let y = pad; y <= bottom; y += 14) {
    for (let x = pad; x <= right; x += 14) {
      if (free(x, y)) spots.push([x, y]);
    }
  }
  const [x, y] = spots[Math.floor(Math.random() * spots.length)] || [pad, pad];
  tap.style.left = `${x + scrollX}px`;
  tap.style.top = `${y + scrollY}px`;
}

function soundtrack() {
  const button = document.querySelector('#music');
  const audio = document.querySelector('audio');
  audio.volume = 0.05;
  function reflect() {
    button.classList.toggle('playing', !audio.paused);
    button.setAttribute('aria-label', audio.paused ? 'Play music' : 'Pause music');
  }
  function unavailable() {
    document.querySelector('#status').textContent = 'Audio unavailable';
    button.disabled = true;
    tap.hidden = true;
  }
  async function start() {
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') unavailable();
    }
  }
  audio.onplaying = () => {
    if (document.activeElement === tap) button.focus({preventScroll:true});
    tap.hidden = true;
    reflect();
  };
  audio.onpause = reflect;
  audio.onerror = unavailable;
  button.onclick = () => {
    if (audio.paused) start();
    else audio.pause();
  };
  if ('mediaSession' in navigator && 'MediaMetadata' in window) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'Black Fingernails (lowquality bassboost)',
      artist: 'Lil Peep · elisei',
      artwork: [{ src: document.querySelector('#cover').src, sizes: '500x500', type: 'image/jpeg' }]
    });
  }
  tap.onclick = start;
  tap.hidden = false;
  positionTap();
  window.addEventListener('resize', positionTap);
  window.addEventListener('hashchange', positionTap);
}
soundtrack();

// Standard GitHub Pages sites: owner.github.io/ or owner.github.io/repository/.
async function findInstaller() {
  if (location.hash !== '#projects') return;
  const host = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (!host) return;
  const repo = location.pathname.split('/')[1] || location.hostname;
  const name = repo === 'index.html' ? location.hostname : repo;
  if (!/^[\w.-]+$/.test(name)) return;
  window.removeEventListener('hashchange', findInstaller);
  const project = `${host[1]}/${name}`;
  const status = document.querySelector('#release-status');
  const link = document.querySelector('.download');
  status.textContent = 'Checking for a release…';
  try {
    const response = await fetch(`https://api.github.com/repos/${project}/releases/latest`, {
      signal: AbortSignal.timeout(8000)
    });
    if (response.status === 404) {
      status.textContent = 'Download not available yet.';
      return;
    }
    if (!response.ok) throw new Error('Release lookup failed');
    const release = await response.json();
    const installer = release.assets.find(asset => asset.name === 'L33t-Setup.exe');
    if (!installer) {
      status.textContent = 'Download not available yet.';
      return;
    }
    link.href = installer.browser_download_url;
    document.querySelector('#projects .bio + p').textContent =
      `Windows x64 · ${Math.round(installer.size / 1000000)} MB`;
  } catch {
    link.href = `https://github.com/${project}/releases`;
    link.textContent = 'GitHub Releases ↗';
  } finally {
    if (link.hasAttribute('href')) {
      link.hidden = false;
      status.hidden = true;
    }
    positionTap();
  }
}
window.addEventListener('hashchange', findInstaller);
findInstaller();
