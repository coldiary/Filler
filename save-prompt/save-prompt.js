// Filler — Save Prompt (injected into page)
// Creates a shadow-DOM panel prompting the user to save or update a profile.

(() => {
  // Prevent double injection
  if (document.getElementById('filler-save-prompt-host')) return;

  let extractedData = null;
  let existingProfiles = {};

  // Listen for the data from the service worker
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SHOW_SAVE_PROMPT') {
      extractedData = message.data;
      loadProfilesAndShow();
    }
  });

  async function loadProfilesAndShow() {
    const { profiles } = await chrome.storage.local.get('profiles');
    existingProfiles = profiles || {};
    render();
  }

  function render() {
    // Create host element
    const host = document.createElement('div');
    host.id = 'filler-save-prompt-host';
    host.style.cssText =
      'position:fixed;bottom:20px;right:20px;z-index:2147483647;' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

    const shadow = host.attachShadow({ mode: 'closed' });

    // Find matching profiles and list all profiles
    const matches = findMatchingProfiles();
    const matchIds = new Set(matches.map(m => m.id));
    const otherProfiles = Object.entries(existingProfiles)
      .filter(([id]) => !matchIds.has(id))
      .map(([id, p]) => ({ id, label: p.label || 'Untitled' }))
      .sort((a, b) => a.label.localeCompare(b.label));

    shadow.innerHTML = `
      <style>
        :host { all: initial; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        .panel {
          width: 320px;
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 8px 30px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05);
          overflow: hidden;
          animation: slideUp 0.25s ease;
          font-size: 14px;
          color: #1a1a1a;
        }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
        .panel-header {
          padding: 14px 16px;
          background: #f8f9fa;
          border-bottom: 1px solid #e5e7eb;
          font-weight: 700;
          font-size: 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .btn-close {
          background: none; border: none; cursor: pointer;
          font-size: 18px; color: #9ca3af; line-height: 1;
        }
        .btn-close:hover { color: #374151; }
        .panel-body { padding: 14px 16px; }
        .preview {
          font-size: 12px; color: #6b7280;
          margin-bottom: 12px; line-height: 1.5;
          max-height: 120px; overflow-y: auto;
        }
        .preview strong { color: #374151; }
        .field {
          margin-bottom: 10px;
        }
        .field label {
          display: block; font-size: 12px; font-weight: 500;
          color: #374151; margin-bottom: 3px;
        }
        .field input, .field select {
          width: 100%; padding: 6px 10px;
          border: 1px solid #d1d5db; border-radius: 6px;
          font-size: 13px;
        }
        .field input:focus, .field select:focus {
          outline: none; border-color: #2563eb;
        }
        .actions { display: flex; gap: 8px; margin-top: 14px; }
        .btn {
          flex: 1; padding: 8px 12px; border: none; border-radius: 6px;
          font-size: 13px; font-weight: 600; cursor: pointer;
        }
        .btn-save { background: #2563eb; color: #fff; }
        .btn-save:hover { background: #1d4ed8; }
        .btn-dismiss { background: #f3f4f6; color: #374151; }
        .btn-dismiss:hover { background: #e5e7eb; }
        .success {
          padding: 20px; text-align: center;
          font-weight: 600; color: #059669;
        }
      </style>

      <div class="panel">
        <div class="panel-header">
          <span>Save Profile?</span>
          <button class="btn-close" id="btn-close">&times;</button>
        </div>
        <div class="panel-body" id="panel-body">
          <div class="preview" id="preview"></div>
          <div class="field">
            <label for="save-mode">Action</label>
            <select id="save-mode">
              <option value="new">Create new profile</option>
              ${matches.length ? `<optgroup label="Suggested matches">` +
                matches.map(m => `<option value="${m.id}">Update: ${escHtml(m.label)}</option>`).join('') +
                `</optgroup>` : ''}
              ${otherProfiles.length ? `<optgroup label="Other profiles">` +
                otherProfiles.map(p => `<option value="${p.id}">Update: ${escHtml(p.label)}</option>`).join('') +
                `</optgroup>` : ''}
            </select>
          </div>
          <div class="field" id="label-field">
            <label for="save-label">Profile Label</label>
            <input type="text" id="save-label" placeholder="e.g. QA Standard User">
          </div>
          <div class="actions">
            <button class="btn btn-save" id="btn-save">Save</button>
            <button class="btn btn-dismiss" id="btn-dismiss">Dismiss</button>
          </div>
        </div>
      </div>
    `;

    // Populate preview
    const preview = shadow.getElementById('preview');
    const previewParts = [];
    for (const [key, val] of Object.entries(extractedData)) {
      previewParts.push(`<strong>${escHtml(key)}:</strong> ${escHtml(val)}`);
    }
    preview.innerHTML = previewParts.join('<br>');

    // Toggle label field visibility based on mode
    const modeSelect = shadow.getElementById('save-mode');
    const labelField = shadow.getElementById('label-field');
    modeSelect.addEventListener('change', () => {
      labelField.style.display = modeSelect.value === 'new' ? '' : 'none';
    });

    // Close
    const close = () => host.remove();
    shadow.getElementById('btn-close').addEventListener('click', close);
    shadow.getElementById('btn-dismiss').addEventListener('click', close);

    // Save
    shadow.getElementById('btn-save').addEventListener('click', async () => {
      const mode = modeSelect.value;
      let profile;

      if (mode === 'new') {
        const label = shadow.getElementById('save-label').value.trim() || 'Imported Profile';
        profile = { ...extractedData, label };
      } else {
        // Update existing
        const existing = existingProfiles[mode];
        profile = { ...existing, ...extractedData, id: mode };
      }

      await chrome.runtime.sendMessage({ type: 'SAVE_PROFILE', profile });

      // Show success
      shadow.getElementById('panel-body').innerHTML =
        '<div class="success">Profile saved!</div>';
      setTimeout(close, 1500);
    });

    document.body.appendChild(host);
  }

  function findMatchingProfiles() {
    if (!extractedData) return [];
    const dataKeys = Object.keys(extractedData).filter(k => extractedData[k]);
    if (dataKeys.length === 0) return [];

    const matches = [];
    for (const [id, profile] of Object.entries(existingProfiles)) {
      let matchCount = 0;
      for (const key of dataKeys) {
        if (profile[key] && profile[key].toLowerCase() === extractedData[key].toLowerCase()) {
          matchCount++;
        }
      }
      const ratio = matchCount / dataKeys.length;
      if (ratio >= 0.7) {
        matches.push({ id, label: profile.label || 'Untitled', ratio });
      }
    }
    return matches.sort((a, b) => b.ratio - a.ratio);
  }

  function escHtml(str) {
    const d = document.createElement('span');
    d.textContent = str || '';
    return d.innerHTML;
  }
})();
