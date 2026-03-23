// Filler — Form Submission Listener
// When enabled, intercepts form submissions and extracts address data.

(() => {
  let listening = false;
  let observer = null;
  const trackedForms = new WeakSet();

  // Check initial setting
  chrome.storage.local.get('settings').then(({ settings }) => {
    if (settings?.listenToForms) startListening();
  });

  // React to setting changes in real time
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.settings) return;
    const newVal = changes.settings.newValue;
    if (newVal?.listenToForms && !listening) {
      startListening();
    } else if (!newVal?.listenToForms && listening) {
      stopListening();
    }
  });

  function startListening() {
    listening = true;
    attachToExistingForms();
    observeNewForms();
  }

  function stopListening() {
    listening = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function attachToExistingForms() {
    document.querySelectorAll('form').forEach(attachToForm);
  }

  function attachToForm(form) {
    if (trackedForms.has(form)) return;
    trackedForms.add(form);
    form.addEventListener('submit', onFormSubmit, { capture: true });
  }

  function observeNewForms() {
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          if (node.tagName === 'FORM') attachToForm(node);
          node.querySelectorAll?.('form').forEach(attachToForm);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function onFormSubmit(event) {
    // Never block the submission
    const form = event.target;
    if (!form || form.tagName !== 'FORM') return;

    try {
      const { profileData, addressFieldCount } =
        globalThis.FillerFieldMatchers.extractProfileFromForm(form);

      // Only prompt if ≥3 address-related fields were detected
      if (addressFieldCount < 3) return;

      chrome.runtime.sendMessage({
        type: 'FORM_SUBMITTED',
        data: profileData,
      });
    } catch (err) {
      console.error('[Filler] Error extracting form data:', err);
    }
  }

  // Also handle click-based submissions (buttons outside <form>)
  document.addEventListener('click', (e) => {
    if (!listening) return;
    const btn = e.target.closest('button, input[type="submit"], [role="button"]');
    if (!btn) return;

    const isSubmitLike =
      btn.type === 'submit' ||
      /submit|place\s*order|checkout|save|continue/i.test(btn.textContent);

    if (!isSubmitLike) return;

    // Walk up to find a form-like container
    const form = btn.closest('form');
    if (!form) return; // Only handle actual forms for now

    // The submit event handler will catch it
  }, { capture: true });
})();
