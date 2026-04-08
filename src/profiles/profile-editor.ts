import type { FieldDef } from '../types';
import { FORM_TYPES, getFormType, getFormTypeKeys, getFieldDef } from '../lib/constants';
import { FillerStorage } from '../lib/storage';
import { escHtml } from '../lib/utils';

document.addEventListener('DOMContentLoaded', init);

let editingId: string | null = null;
let currentType = 'address';

async function init(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  editingId = params.get('id');

  // Populate type dropdown from registry
  const typeSelect = document.getElementById('field-type') as HTMLSelectElement;
  const typeKeys = getFormTypeKeys();
  for (const key of typeKeys) {
    const typeDef = getFormType(key);
    const option = document.createElement('option');
    option.value = key;
    option.textContent = typeDef.label;
    typeSelect.appendChild(option);
  }

  // Default type from URL param
  const urlType = params.get('type');
  if (urlType && FORM_TYPES[urlType]) {
    currentType = urlType;
  }
  typeSelect.value = currentType;

  // Render initial sections
  renderEditorSections(currentType);

  // Type change -> re-render sections
  typeSelect.addEventListener('change', () => {
    currentType = typeSelect.value;
    renderEditorSections(currentType);
  });

  if (editingId) {
    document.getElementById('page-title')!.textContent = 'Edit Profile';
    document.getElementById('page-subtitle')!.textContent = 'Update your autofill profile details.';
    typeSelect.disabled = true; // Can't change type of existing profile

    const profile = await FillerStorage.getProfile(editingId);
    if (profile) {
      currentType = profile.type || 'address';
      typeSelect.value = currentType;
      renderEditorSections(currentType);
      populateForm(profile);
    }
  }

  document.getElementById('profile-form')!.addEventListener('submit', onSubmit);
  document.getElementById('btn-cancel')!.addEventListener('click', () => window.close());
}

function renderEditorSections(typeKey: string): void {
  const typeDef = getFormType(typeKey);
  const container = document.getElementById('editor-sections')!;
  container.innerHTML = '';

  // Build a set of field keys that should be rendered in rows
  const rowMap = new Map<string, string[]>();
  for (const row of typeDef.editorFieldRows || []) {
    for (const key of row) {
      rowMap.set(key, row);
    }
  }

  for (const section of typeDef.editorSections) {
    const sectionEl = document.createElement('div');
    sectionEl.className = 'form-section';

    // Section title
    const titleEl = document.createElement('div');
    titleEl.className = 'section-title';
    titleEl.innerHTML = `
      <div class="section-icon ${escHtml(section.colorClass)}">
        ${section.icon}
      </div>
      <h2>${escHtml(section.title)}</h2>
    `;
    sectionEl.appendChild(titleEl);

    // Render fields, grouping row-pairs together
    const rendered = new Set<string>();
    for (const fieldKey of section.fields) {
      if (rendered.has(fieldKey)) continue;

      const row = rowMap.get(fieldKey);
      // Check if this field is part of a multi-field row where all fields are in this section
      if (row && row.length > 1 && row.every(k => section.fields.includes(k))) {
        // Render as a row
        const rowEl = document.createElement('div');
        rowEl.className = 'field-row';
        for (const rowKey of row) {
          rowEl.appendChild(buildFieldElement(typeKey, rowKey));
          rendered.add(rowKey);
        }
        sectionEl.appendChild(rowEl);
      } else {
        // Render as a single field
        sectionEl.appendChild(buildFieldElement(typeKey, fieldKey));
        rendered.add(fieldKey);
      }
    }

    container.appendChild(sectionEl);
  }
}

function buildFieldElement(typeKey: string, fieldKey: string): HTMLElement {
  const fieldDef = getFieldDef(typeKey, fieldKey);
  if (!fieldDef) return document.createElement('div');

  const wrapper = document.createElement('div');
  wrapper.className = 'field';

  const label = document.createElement('label');
  label.setAttribute('for', `field-${fieldKey}`);
  label.textContent = fieldDef.label;
  if (fieldDef.required) {
    const req = document.createElement('span');
    req.className = 'required';
    req.textContent = '*';
    label.appendChild(req);
  }
  wrapper.appendChild(label);

  const isSensitive = !!fieldDef.sensitive;

  if (isSensitive) {
    // Password field with show/hide toggle
    const inputWrapper = document.createElement('div');
    inputWrapper.className = 'input-password-wrapper';

    const input = document.createElement('input');
    input.type = 'password';
    input.id = `field-${fieldKey}`;
    input.name = fieldKey;
    input.placeholder = getPlaceholder(fieldKey);
    if (fieldDef.required) input.required = true;

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-toggle-password';
    toggleBtn.title = 'Show/hide password';
    toggleBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
    toggleBtn.addEventListener('click', () => {
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      toggleBtn.innerHTML = isPassword
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
    });

    inputWrapper.appendChild(input);
    inputWrapper.appendChild(toggleBtn);
    wrapper.appendChild(inputWrapper);
  } else {
    const input = document.createElement('input');
    input.type = getInputType(fieldKey);
    input.id = `field-${fieldKey}`;
    input.name = fieldKey;
    input.placeholder = getPlaceholder(fieldKey);
    if (fieldDef.required) input.required = true;
    wrapper.appendChild(input);
  }

  return wrapper;
}

function getInputType(fieldKey: string): string {
  const map: Record<string, string> = { email: 'email', phone: 'tel', password: 'password' };
  return map[fieldKey] || 'text';
}

function getPlaceholder(fieldKey: string): string {
  const map: Record<string, string> = {
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane@example.com',
    phone: '+1-555-123-4567',
    company: 'Acme Corp',
    addressLine1: '123 Main St',
    addressLine2: 'Apt 4B',
    city: 'Springfield',
    state: 'IL',
    zip: '62704',
    country: 'US',
    username: 'janedoe',
    password: '\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022',
  };
  return map[fieldKey] || '';
}

function populateForm(profile: Record<string, string | undefined>): void {
  const typeDef = getFormType((profile.type as string) || 'address');
  const allKeys = ['label', ...typeDef.fields.map((f: FieldDef) => f.key)];
  for (const key of allKeys) {
    const input = document.getElementById(`field-${key}`) as HTMLInputElement | null;
    if (input && profile[key]) {
      input.value = profile[key] as string;
    }
  }
}

async function onSubmit(e: Event): Promise<void> {
  e.preventDefault();

  const typeDef = getFormType(currentType);
  const allKeys = ['label', ...typeDef.fields.map((f: FieldDef) => f.key)];

  const profile: Record<string, string> = { type: currentType };
  for (const key of allKeys) {
    const input = document.getElementById(`field-${key}`) as HTMLInputElement | null;
    if (input) {
      profile[key] = input.value.trim();
    }
  }

  if (!profile.label) {
    alert('Profile label is required.');
    return;
  }

  if (editingId) {
    profile.id = editingId;
    // Preserve original creation date
    const existing = await FillerStorage.getProfile(editingId);
    if (existing) {
      profile.createdAt = existing.createdAt;
    }
  }

  await FillerStorage.saveProfile(profile);
  window.close();
}
