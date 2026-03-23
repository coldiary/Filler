document.addEventListener('DOMContentLoaded', init);

async function init() {
  await renderProfiles();

  document.getElementById('btn-add').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('profiles/profile-editor.html') });
  });

  document.getElementById('btn-settings').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
  });
}

async function renderProfiles() {
  const profiles = await FillerStorage.getProfiles();
  const list = document.getElementById('profile-list');
  const empty = document.getElementById('empty-state');
  const entries = Object.values(profiles);

  list.innerHTML = '';

  if (entries.length === 0) {
    empty.hidden = false;
    list.hidden = true;
    return;
  }

  empty.hidden = true;
  list.hidden = false;

  // Sort by label
  entries.sort((a, b) => (a.label || '').localeCompare(b.label || ''));

  for (const profile of entries) {
    const item = document.createElement('div');
    item.className = 'profile-item';

    const summary = buildSummary(profile);

    item.innerHTML = `
      <div class="profile-info">
        <div class="profile-label">${escHtml(profile.label || 'Untitled')}</div>
        <div class="profile-summary">${escHtml(summary)}</div>
      </div>
      <div class="profile-actions">
        <button class="btn btn-fill" data-id="${profile.id}" title="Autofill this profile">Fill</button>
        <button class="btn btn-edit" data-id="${profile.id}" title="Edit profile">Edit</button>
        <button class="btn btn-delete" data-id="${profile.id}" title="Delete profile">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        </button>
      </div>
    `;

    // Autofill
    item.querySelector('.btn-fill').addEventListener('click', () => autofill(profile));

    // Edit
    item.querySelector('.btn-edit').addEventListener('click', () => {
      chrome.tabs.create({
        url: chrome.runtime.getURL(`profiles/profile-editor.html?id=${profile.id}`),
      });
    });

    // Delete
    item.querySelector('.btn-delete').addEventListener('click', async () => {
      if (confirm(`Delete "${profile.label}"?`)) {
        await FillerStorage.deleteProfile(profile.id);
        await renderProfiles();
      }
    });

    list.appendChild(item);
  }
}

async function autofill(profile) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  chrome.tabs.sendMessage(tab.id, { type: 'AUTOFILL', profile }, (response) => {
    if (chrome.runtime.lastError) {
      showToast('Could not connect to page. Try refreshing.');
      return;
    }
    if (response?.success) {
      showToast(`Filled ${response.filled} field(s)`);
    } else {
      showToast(response?.error || 'Autofill failed');
    }
  });
}

function buildSummary(profile) {
  const parts = [];
  if (profile.firstName || profile.lastName) {
    parts.push([profile.firstName, profile.lastName].filter(Boolean).join(' '));
  }
  if (profile.email) parts.push(profile.email);
  if (profile.city) parts.push(profile.city);
  return parts.join(' \u2022 ') || 'Empty profile';
}

function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.style.cssText =
      'position:fixed;bottom:12px;left:50%;transform:translateX(-50%);' +
      'background:#111827;color:#fff;padding:6px 14px;border-radius:6px;' +
      'font-size:12px;z-index:9999;opacity:0;transition:opacity 0.2s;';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  setTimeout(() => { toast.style.opacity = '0'; }, 2000);
}

function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
