import type { Profile } from '../types';
import { MESSAGE_TYPES } from '../types';
import { getFormType, getFormTypeKeys } from '../lib/constants';
import { FillerStorage } from '../lib/storage';
import { escHtml } from '../lib/utils';

document.addEventListener('DOMContentLoaded', init);

const AVATAR_COLORS = [
  '#667eea', '#f093fb', '#4fd1c5', '#f6ad55',
  '#fc8181', '#68d391', '#63b3ed', '#d6bcfa',
  '#f687b3', '#76e4f7', '#9ae6b4', '#fbd38d',
];

let currentFilter = 'all';

async function init(): Promise<void> {
  // Populate type filter dropdown
  const filterSelect = document.getElementById('type-filter') as HTMLSelectElement;
  for (const key of getFormTypeKeys()) {
    const typeDef = getFormType(key);
    const option = document.createElement('option');
    option.value = key;
    option.textContent = typeDef.label;
    filterSelect.appendChild(option);
  }
  filterSelect.addEventListener('change', () => {
    currentFilter = filterSelect.value;
    renderProfiles();
  });

  await renderProfiles();
  await initSettings();

  document.getElementById('btn-add')!.addEventListener('click', () => {
    const typeParam = currentFilter !== 'all' ? currentFilter : 'address';
    chrome.tabs.create({ url: chrome.runtime.getURL(`profiles/profile-editor.html?type=${typeParam}`) });
  });

  document.getElementById('btn-settings')!.addEventListener('click', () => {
    const viewProfiles = document.getElementById('view-profiles')!;
    const viewSettings = document.getElementById('view-settings')!;
    const isShowingSettings = !(viewSettings as HTMLElement & { hidden: boolean }).hidden;

    (viewProfiles as HTMLElement & { hidden: boolean }).hidden = !isShowingSettings;
    (viewSettings as HTMLElement & { hidden: boolean }).hidden = isShowingSettings;
  });
}

async function initSettings(): Promise<void> {
  const toggle = document.getElementById('toggle-listen') as HTMLInputElement;
  const settings = await FillerStorage.getSettings();

  toggle.checked = !!settings.listenToForms;

  toggle.addEventListener('change', async () => {
    await FillerStorage.updateSettings({ listenToForms: toggle.checked });
  });
}

function getAvatarColor(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(label: string): string {
  const words = (label || 'U').trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return words[0].substring(0, 2).toUpperCase();
}

async function renderProfiles(): Promise<void> {
  const profiles = await FillerStorage.getProfiles();
  const list = document.getElementById('profile-list')!;
  const empty = document.getElementById('empty-state')! as HTMLElement & { hidden: boolean };
  const emptyText = document.getElementById('empty-state-text')!;
  let entries = Object.values(profiles);

  list.innerHTML = '';

  // Apply filter
  if (currentFilter !== 'all') {
    entries = entries.filter(p => (p.type || 'address') === currentFilter);
  }

  if (entries.length === 0) {
    empty.hidden = false;
    (list as HTMLElement & { hidden: boolean }).hidden = true;
    // Adapt empty state message
    if (currentFilter !== 'all') {
      const typeDef = getFormType(currentFilter);
      emptyText.innerHTML = `<strong>No ${escHtml(typeDef.label.toLowerCase())} profiles yet</strong> Add your first ${escHtml(typeDef.label.toLowerCase())} profile to get started.`;
    } else {
      emptyText.innerHTML = '<strong>No profiles yet</strong> Add your first profile to start autofilling forms.';
    }
    return;
  }

  empty.hidden = true;
  (list as HTMLElement & { hidden: boolean }).hidden = false;

  if (currentFilter === 'all') {
    // Group by type
    const groups: Record<string, Profile[]> = {};
    for (const profile of entries) {
      const type = profile.type || 'address';
      if (!groups[type]) groups[type] = [];
      groups[type].push(profile);
    }

    // Render each group in registry order
    for (const typeKey of getFormTypeKeys()) {
      const group = groups[typeKey];
      if (!group || group.length === 0) continue;

      // Sort alphabetically within group
      group.sort((a, b) => (a.label || '').localeCompare(b.label || ''));

      const typeDef = getFormType(typeKey);

      // Group header
      const header = document.createElement('div');
      header.className = 'type-group-header';
      header.innerHTML = `
        <span class="type-group-icon" style="color:${typeDef.badgeColor}">${typeDef.icon}</span>
        <span>${escHtml(typeDef.label)}</span>
        <span class="type-group-count">${group.length}</span>
      `;
      list.appendChild(header);

      for (const profile of group) {
        list.appendChild(buildProfileItem(profile));
      }
    }
  } else {
    // Flat list, sorted alphabetically
    entries.sort((a, b) => (a.label || '').localeCompare(b.label || ''));
    for (const profile of entries) {
      list.appendChild(buildProfileItem(profile));
    }
  }
}

function buildProfileItem(profile: Profile): HTMLElement {
  const item = document.createElement('div');
  item.className = 'profile-item';

  const typeDef = getFormType(profile.type || 'address');
  const summary = typeDef.buildSummary(profile);
  const initials = getInitials(profile.label || 'Untitled');
  const color = getAvatarColor(profile.label || 'Untitled');

  item.innerHTML = `
    <div class="profile-avatar" style="background:${color}">${escHtml(initials)}</div>
    <div class="profile-info">
      <div class="profile-label">
        ${escHtml(profile.label || 'Untitled')}
        <span class="type-badge" style="background:${typeDef.badgeColor}15;color:${typeDef.badgeColor}">${escHtml(typeDef.label)}</span>
      </div>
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
  item.querySelector('.btn-fill')!.addEventListener('click', () => autofill(profile));

  // Edit
  item.querySelector('.btn-edit')!.addEventListener('click', () => {
    chrome.tabs.create({
      url: chrome.runtime.getURL(`profiles/profile-editor.html?id=${profile.id}`),
    });
  });

  // Delete
  item.querySelector('.btn-delete')!.addEventListener('click', async () => {
    if (confirm(`Delete "${profile.label}"?`)) {
      await FillerStorage.deleteProfile(profile.id);
      await renderProfiles();
    }
  });

  return item;
}

async function autofill(profile: Profile): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  chrome.tabs.sendMessage(tab.id, { type: MESSAGE_TYPES.AUTOFILL, profile }, (response) => {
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

let toastTimer: ReturnType<typeof setTimeout> | null = null;

function showToast(msg: string): void {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast!.classList.remove('visible'); }, 2200);
}
