const FillerStorage = {
  // ── Profiles ──────────────────────────────────────────────

  async getProfiles() {
    const { profiles } = await chrome.storage.local.get('profiles');
    return profiles || {};
  },

  async getProfile(id) {
    const profiles = await this.getProfiles();
    return profiles[id] || null;
  },

  async saveProfile(profile) {
    const profiles = await this.getProfiles();
    const now = new Date().toISOString();

    if (!profile.id) {
      profile.id = crypto.randomUUID();
      profile.createdAt = now;
    }
    profile.updatedAt = now;

    profiles[profile.id] = profile;
    await chrome.storage.local.set({ profiles });
    return profile;
  },

  async deleteProfile(id) {
    const profiles = await this.getProfiles();
    delete profiles[id];
    await chrome.storage.local.set({ profiles });
  },

  // ── Settings ──────────────────────────────────────────────

  async getSettings() {
    const { settings } = await chrome.storage.local.get('settings');
    return settings || { listenToForms: false };
  },

  async updateSettings(partial) {
    const current = await this.getSettings();
    const updated = { ...current, ...partial };
    await chrome.storage.local.set({ settings: updated });
    return updated;
  },
};

if (typeof globalThis !== 'undefined') {
  globalThis.FillerStorage = FillerStorage;
}
