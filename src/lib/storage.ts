import type { Profile, Settings } from '../types';
import { DEFAULT_FORM_TYPE, DEFAULT_SETTINGS } from './constants';

// ── Chrome Storage Wrapper ─────────────────────────────────────────

export const FillerStorage = {
  // ── Profiles ──────────────────────────────────────────────

  async getProfiles(): Promise<Record<string, Profile>> {
    const { profiles } = await chrome.storage.local.get('profiles');
    const all: Record<string, Profile> = (profiles as Record<string, Profile>) || {};
    // Normalize legacy profiles: default type
    for (const id in all) {
      if (!all[id].type) all[id].type = DEFAULT_FORM_TYPE;
    }
    return all;
  },

  async getProfile(id: string): Promise<Profile | null> {
    const profiles = await this.getProfiles();
    return profiles[id] || null;
  },

  async saveProfile(profile: Partial<Profile>): Promise<Profile> {
    const profiles = await this.getProfiles();
    const now = new Date().toISOString();

    if (!profile.id) {
      profile.id = crypto.randomUUID();
      profile.createdAt = now;
    }
    if (!profile.type) {
      profile.type = DEFAULT_FORM_TYPE;
    }
    profile.updatedAt = now;

    profiles[profile.id] = profile as Profile;
    await chrome.storage.local.set({ profiles });
    return profile as Profile;
  },

  async deleteProfile(id: string): Promise<void> {
    const profiles = await this.getProfiles();
    delete profiles[id];
    await chrome.storage.local.set({ profiles });
  },

  // ── Settings ──────────────────────────────────────────────

  async getSettings(): Promise<Settings> {
    const { settings } = await chrome.storage.local.get('settings');
    return (settings as Settings) || { ...DEFAULT_SETTINGS };
  },

  async updateSettings(partial: Partial<Settings>): Promise<Settings> {
    const current = await this.getSettings();
    const updated = { ...current, ...partial };
    await chrome.storage.local.set({ settings: updated });
    return updated;
  },
};
