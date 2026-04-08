import type { Profile } from '../types';
import { MESSAGE_TYPES } from '../types';
import { COUNTRY_MAP } from '../lib/constants';
import { findFieldMappings } from './field-matchers';

// Build reverse country map once at module level (cached)
const reverseCountry: Record<string, string> = {};
for (const [code, name] of Object.entries(COUNTRY_MAP)) {
  reverseCountry[name.toLowerCase()] = code.toLowerCase();
  reverseCountry[code.toLowerCase()] = name.toLowerCase();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message.type !== MESSAGE_TYPES.AUTOFILL) return;

  const profile: Profile = message.profile;
  if (!profile) {
    sendResponse({ success: false, error: 'No profile data' });
    return;
  }

  try {
    const filled = fillForm(profile);
    sendResponse({ success: true, filled });
  } catch (err) {
    sendResponse({ success: false, error: (err as Error).message });
  }
});

function fillForm(profile: Profile): number {
  let filledCount = 0;
  const profileType = profile.type || 'address';

  // Collect all form-like containers on the page
  const forms = document.querySelectorAll('form');
  const roots: Array<Element | Document> = forms.length > 0 ? Array.from(forms) : [document];

  for (const root of roots) {
    // Only match fields relevant to the profile's type
    const mappings = findFieldMappings(root, profileType);

    for (const [fieldKey, element] of mappings) {
      const value = profile[fieldKey];
      if (!value) continue;

      if (element.tagName === 'SELECT') {
        fillSelect(element as HTMLSelectElement, value);
      } else {
        fillInput(element as HTMLInputElement, value);
      }
      filledCount++;
    }
  }

  return filledCount;
}

function fillInput(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  // Use native setter to work with React/Vue controlled components
  const nativeSetter =
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set ||
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;

  if (nativeSetter) {
    nativeSetter.call(el, value);
  } else {
    el.value = value;
  }

  // Dispatch events so frameworks pick up the change
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function fillSelect(el: HTMLSelectElement, value: string): void {
  const options = Array.from(el.options);
  const lowerValue = value.toLowerCase();

  // Try exact match on value
  let match = options.find(o => o.value.toLowerCase() === lowerValue);
  // Try exact match on text
  if (!match) match = options.find(o => o.textContent?.trim().toLowerCase() === lowerValue);
  // Try country code/name mapping
  if (!match && reverseCountry[lowerValue]) {
    const alt = reverseCountry[lowerValue];
    match = options.find(o =>
      o.value.toLowerCase() === alt || o.textContent?.trim().toLowerCase() === alt
    );
  }
  // Try partial match on text
  if (!match) match = options.find(o => o.textContent?.trim().toLowerCase().includes(lowerValue));
  // Try partial match on value
  if (!match) match = options.find(o => o.value.toLowerCase().includes(lowerValue));

  if (match) {
    el.value = match.value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
