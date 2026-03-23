// Filler — Autofill Content Script
// Listens for AUTOFILL messages from the popup and fills form fields.

(() => {
  const COUNTRY_MAP = globalThis.FILLER_CONSTANTS?.COUNTRY_MAP || {};

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type !== 'AUTOFILL') return;

    const profile = message.profile;
    if (!profile) {
      sendResponse({ success: false, error: 'No profile data' });
      return;
    }

    try {
      const filled = fillForm(profile);
      sendResponse({ success: true, filled });
    } catch (err) {
      sendResponse({ success: false, error: err.message });
    }
  });

  function fillForm(profile) {
    let filledCount = 0;

    // Collect all form-like containers on the page
    const forms = document.querySelectorAll('form');
    const roots = forms.length > 0 ? Array.from(forms) : [document];

    for (const root of roots) {
      const mappings = globalThis.FillerFieldMatchers.findFieldMappings(root);

      for (const [fieldKey, element] of mappings) {
        const value = profile[fieldKey];
        if (!value) continue;

        if (element.tagName === 'SELECT') {
          fillSelect(element, value);
        } else {
          fillInput(element, value);
        }
        filledCount++;
      }
    }

    return filledCount;
  }

  function fillInput(el, value) {
    // Use native setter to work with React/Vue controlled components
    const nativeSetter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype, 'value'
    )?.set || Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype, 'value'
    )?.set;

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

  function fillSelect(el, value) {
    const options = Array.from(el.options);
    const lowerValue = value.toLowerCase();

    // Build reverse country map for lookup
    const reverseCountry = {};
    for (const [code, name] of Object.entries(COUNTRY_MAP)) {
      reverseCountry[name.toLowerCase()] = code.toLowerCase();
      reverseCountry[code.toLowerCase()] = name.toLowerCase();
    }

    // Try exact match on value
    let match = options.find(o => o.value.toLowerCase() === lowerValue);
    // Try exact match on text
    if (!match) match = options.find(o => o.textContent.trim().toLowerCase() === lowerValue);
    // Try country code/name mapping
    if (!match && reverseCountry[lowerValue]) {
      const alt = reverseCountry[lowerValue];
      match = options.find(o =>
        o.value.toLowerCase() === alt || o.textContent.trim().toLowerCase() === alt
      );
    }
    // Try partial match on text
    if (!match) match = options.find(o => o.textContent.trim().toLowerCase().includes(lowerValue));
    // Try partial match on value
    if (!match) match = options.find(o => o.value.toLowerCase().includes(lowerValue));

    if (match) {
      el.value = match.value;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
})();
