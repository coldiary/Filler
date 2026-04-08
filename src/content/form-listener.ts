import { MESSAGE_TYPES } from '../types';
import { extractProfileFromForm } from './field-matchers';

let listening = false;
let observer: MutationObserver | null = null;
const trackedForms = new WeakSet<HTMLFormElement>();

interface SettingsData {
  listenToForms?: boolean;
}

// Check initial setting
chrome.storage.local.get('settings').then(({ settings }) => {
  if ((settings as SettingsData)?.listenToForms) startListening();
});

// React to setting changes in real time
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.settings) return;
  const newVal = changes.settings.newValue as SettingsData | undefined;
  if (newVal?.listenToForms && !listening) {
    startListening();
  } else if (!newVal?.listenToForms && listening) {
    stopListening();
  }
});

function startListening(): void {
  listening = true;
  attachToExistingForms();
  observeNewForms();
}

function stopListening(): void {
  listening = false;
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

function attachToExistingForms(): void {
  document.querySelectorAll('form').forEach(form => attachToForm(form));
}

function attachToForm(form: HTMLFormElement): void {
  if (trackedForms.has(form)) return;
  trackedForms.add(form);
  form.addEventListener('submit', onFormSubmit, { capture: true });
}

function observeNewForms(): void {
  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const el = node as HTMLElement;
        if (el.tagName === 'FORM') attachToForm(el as HTMLFormElement);
        el.querySelectorAll?.('form').forEach(form => attachToForm(form));
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

function onFormSubmit(event: Event): void {
  // Never block the submission
  const form = event.target as HTMLElement;
  if (!form || form.tagName !== 'FORM') return;

  try {
    const { profileData, detectedType } = extractProfileFromForm(form as HTMLFormElement);

    // Only prompt if a form type was detected
    if (!detectedType) return;

    chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.FORM_SUBMITTED,
      data: profileData,
      formType: detectedType,
    });
  } catch (err) {
    console.error('[Filler] Error extracting form data:', err);
  }
}
