// Filler — Save Prompt (injected into page)
// Creates a shadow-DOM panel prompting the user to save or update a profile.

(() => {
  // Prevent registering multiple listeners across re-injections
  if (window.__fillerSavePromptInstalled) return;
  window.__fillerSavePromptInstalled = true;

  let extractedData = null;
  let existingProfiles = {};

  // Single persistent listener
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'SHOW_SAVE_PROMPT') {
      // Remove any existing prompt before showing a new one
      const existing = document.getElementById('filler-save-prompt-host');
      if (existing) existing.remove();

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
          width: 340px;
          background: #fff;
          border-radius: 16px;
          box-shadow: 0 12px 40px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04);
          overflow: hidden;
          animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          font-size: 14px;
          color: #1a1a2e;
        }
        @keyframes slideUp {
          from { transform: translateY(16px) scale(0.98); opacity: 0; }
          to   { transform: translateY(0) scale(1); opacity: 1; }
        }
        .panel-header {
          padding: 16px 20px;
          background: linear-gradient(135deg, #667eea 0%, #5a67d8 100%);
          color: #fff;
          font-weight: 700;
          font-size: 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .header-left {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .header-icon {
          width: 28px;
          height: 28px;
          background: rgba(255,255,255,0.2);
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(4px);
        }
        .btn-close {
          background: rgba(255,255,255,0.15);
          border: none;
          cursor: pointer;
          font-size: 16px;
          color: rgba(255,255,255,0.8);
          line-height: 1;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }
        .btn-close:hover {
          background: rgba(255,255,255,0.25);
          color: #fff;
        }
        .panel-body { padding: 18px 20px; }
        .preview {
          font-size: 12px;
          color: #8b8fa3;
          margin-bottom: 16px;
          line-height: 1.6;
          max-height: 120px;
          overflow-y: auto;
          background: #f8f9fc;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #eef0f6;
        }
        .preview::-webkit-scrollbar {
          width: 4px;
        }
        .preview::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 2px;
        }
        .preview strong { color: #4a4e69; }
        .field {
          margin-bottom: 12px;
        }
        .field label {
          display: block; font-size: 12px; font-weight: 600;
          color: #5a5e76; margin-bottom: 4px;
          letter-spacing: 0.01em;
        }
        .field input, .field select {
          width: 100%; padding: 8px 12px;
          border: 1.5px solid #e2e4ed; border-radius: 9px;
          font-size: 13px; font-family: inherit;
          color: #1a1a2e;
          background: #fafbfc;
          transition: all 0.2s ease;
        }
        .field input:hover, .field select:hover {
          border-color: #c8cbe0;
        }
        .field input:focus, .field select:focus {
          outline: none;
          border-color: #667eea;
          background: #fff;
          box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
        }
        .actions {
          display: flex;
          gap: 8px;
          margin-top: 16px;
        }
        .btn {
          flex: 1;
          padding: 9px 14px;
          border: none;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.2s ease;
        }
        .btn-save {
          background: linear-gradient(135deg, #667eea 0%, #5a67d8 100%);
          color: #fff;
          box-shadow: 0 2px 8px rgba(102,126,234,0.25);
        }
        .btn-save:hover {
          box-shadow: 0 4px 16px rgba(102,126,234,0.35);
          transform: translateY(-1px);
        }
        .btn-save:active {
          transform: translateY(0);
        }
        .btn-dismiss {
          background: #f5f6fa;
          color: #5a5e76;
          border: 1.5px solid #e2e4ed;
        }
        .btn-dismiss:hover {
          background: #eef0f6;
          border-color: #c8cbe0;
        }
        .success {
          padding: 24px;
          text-align: center;
          animation: fadeIn 0.3s ease;
        }
        .success-icon {
          width: 44px;
          height: 44px;
          margin: 0 auto 10px;
          background: #ecfdf5;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #10b981;
        }
        .success-text {
          font-weight: 600;
          color: #10b981;
          font-size: 14px;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      </style>

      <div class="panel">
        <div class="panel-header">
          <div class="header-left">
            <div class="header-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            </div>
            <span>Save Profile?</span>
          </div>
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
    let closing = false;
    const close = () => {
      if (closing) return;
      closing = true;
      const panel = shadow.querySelector('.panel');
      panel.style.animation = 'none';
      void panel.offsetHeight; // force reflow before transition
      panel.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      panel.style.opacity = '0';
      panel.style.transform = 'translateY(8px) scale(0.98)';
      setTimeout(() => host.remove(), 200);
    };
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
      shadow.getElementById('panel-body').innerHTML = `
        <div class="success">
          <div class="success-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div class="success-text">Profile saved!</div>
        </div>
      `;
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
