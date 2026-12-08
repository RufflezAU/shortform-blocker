import { getSettings, setSettings, DEFAULT_SETTINGS, deepMerge } from '../lib/common.js';

const PLATFORM_NAMES = {
  youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram',
  tiktok: 'TikTok', reddit: 'Reddit', snapchat: 'Snapchat',
  twitter: 'X / Twitter', pinterest: 'Pinterest'
};

let settings = null;

async function init() {
  settings = await getSettings();
  render();
  bind();
}

function deepMergeClone(base, override) {
  return deepMerge(JSON.parse(JSON.stringify(base)), override);
}

function render() {
  document.getElementById('masterToggle').checked = !!settings.enabled;
  document.getElementById('hideShelves').checked = !!settings.hideShelves;
  document.getElementById('blockNavigation').checked = !!settings.blockNavigation;
  document.getElementById('redirectShorts').checked = !!settings.redirectShortsToWatch;
  document.getElementById('allowMinutes').value = settings.allowOnceMinutes ?? 5;
  document.getElementById('frictionPhrase').value = settings.frictionPhrase ?? 'I will stop scrolling';
  document.getElementById('focusEnabled').checked = !!settings.focusMode?.enabled;
  document.getElementById('focusStart').value = settings.focusMode?.start ?? '22:00';
  document.getElementById('focusEnd').value = settings.focusMode?.end ?? '06:00';
  document.getElementById('statToday').textContent = settings.stats?.today ?? 0;
  document.getElementById('statTotal').textContent = settings.stats?.blocked ?? 0;

  const container = document.getElementById('platforms');
  container.textContent = '';
  for (const [key, name] of Object.entries(PLATFORM_NAMES)) {
    const pcfg = settings.platforms[key] || {};

    const row = document.createElement('div');
    row.className = 'platform-row';
    const nameSpan = document.createElement('span');
    nameSpan.className = 'name';
    nameSpan.textContent = name;
    row.appendChild(nameSpan);

    const sub = document.createElement('span');
    sub.className = 'sub';
    const sw = document.createElement('label');
    sw.className = 'switch';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.dataset.plat = key;
    cb.dataset.field = 'enabled';
    if (pcfg.enabled !== false) cb.checked = true;
    const slider = document.createElement('span');
    slider.className = 'slider';
    sw.appendChild(cb);
    sw.appendChild(slider);
    sub.appendChild(sw);
    row.appendChild(sub);
    container.appendChild(row);

    const details = document.createElement('details');
    details.className = 'plat-details';
    const summary = document.createElement('summary');
    summary.textContent = 'options';
    details.appendChild(summary);
    const inner = document.createElement('div');
    inner.className = 'inner';

    function addCb(field, labelText, checked) {
      const label = document.createElement('label');
      label.className = 'small';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.plat = key;
      input.dataset.field = field;
      if (checked) input.checked = true;
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + labelText));
      inner.appendChild(label);
      inner.appendChild(document.createElement('br'));
    }
    addCb('hideShelves', 'hide shelves', pcfg.hideShelves !== false);
    addCb('blockNav', 'block navigation', pcfg.blockNav !== false);
    if (key === 'youtube') addCb('redirectShortsToWatch', 'redirect shorts to watch', !!pcfg.redirectShortsToWatch);
    if (key === 'tiktok') addCb('blockSite', 'block entire site', !!pcfg.blockSite);
    details.appendChild(inner);
    container.appendChild(details);
  }

  updateStatus();
}

function updateStatus() {
  const el = document.getElementById('statusText');
  if (settings.enabled) { el.textContent = 'Active'; el.classList.remove('off'); }
  else { el.textContent = 'Disabled'; el.classList.add('off'); }
}

async function persist() {
  await chrome.runtime.sendMessage({ type: 'setSettings', settings });
  await chrome.storage.sync.set({ settings });
  updateStatus();
  const s = await getSettings();
  settings = s;
  document.getElementById('statToday').textContent = s.stats?.today ?? 0;
  document.getElementById('statTotal').textContent = s.stats?.blocked ?? 0;
}

function bind() {
  const on = (id, fn) => document.getElementById(id).addEventListener('change', fn);
  on('masterToggle', async (e) => { settings.enabled = e.target.checked; await persist(); });
  on('hideShelves', async (e) => { settings.hideShelves = e.target.checked; await persist(); });
  on('blockNavigation', async (e) => { settings.blockNavigation = e.target.checked; await persist(); });
  on('redirectShorts', async (e) => { settings.redirectShortsToWatch = e.target.checked; await persist(); });
  on('allowMinutes', async (e) => { settings.allowOnceMinutes = Number(e.target.value) || 5; await persist(); });
  on('frictionPhrase', async (e) => { settings.frictionPhrase = e.target.value || 'I will stop scrolling'; await persist(); });
  on('focusEnabled', async (e) => { settings.focusMode = settings.focusMode || {}; settings.focusMode.enabled = e.target.checked; await persist(); });
  on('focusStart', async (e) => { settings.focusMode = settings.focusMode || {}; settings.focusMode.start = e.target.value; await persist(); });
  on('focusEnd', async (e) => { settings.focusMode = settings.focusMode || {}; settings.focusMode.end = e.target.value; await persist(); });

  document.getElementById('platforms').addEventListener('change', async (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.plat) return;
    const key = t.dataset.plat;
    const field = t.dataset.field;
    settings.platforms[key] = settings.platforms[key] || {};
    settings.platforms[key][field] = t.type === 'checkbox' ? t.checked : t.value;
    await persist();
  });

  document.getElementById('resetStats').addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'resetStats' });
    const s = await getSettings();
    settings = s;
    document.getElementById('statToday').textContent = s.stats.today || 0;
    document.getElementById('statTotal').textContent = s.stats.blocked || 0;
  });
}

init();
