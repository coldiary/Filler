import type { FieldDef, FormTypeDef, Profile, Settings } from '../types';

// ── Form Type Registry ─────────────────────────────────────────────
// Each entry fully describes a profile type: its fields, editor layout,
// detection config, display metadata, and summary builder.
// To add a new type (e.g. "payment"), just add an entry here.

export const FORM_TYPES: Record<string, FormTypeDef> = {
  address: {
    key: 'address',
    label: 'Address',
    icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    badgeColor: '#f59e0b',
    fields: [
      { key: 'firstName',    label: 'First Name',        autocomplete: ['given-name'],                       required: false },
      { key: 'lastName',     label: 'Last Name',         autocomplete: ['family-name'],                      required: false },
      { key: 'email',        label: 'Email',             autocomplete: ['email'],                            required: false },
      { key: 'phone',        label: 'Phone',             autocomplete: ['tel', 'tel-national'],              required: false },
      { key: 'company',      label: 'Company',           autocomplete: ['organization'],                     required: false },
      { key: 'addressLine1', label: 'Address Line 1',    autocomplete: ['address-line1', 'street-address'],  required: false },
      { key: 'addressLine2', label: 'Address Line 2',    autocomplete: ['address-line2'],                    required: false },
      { key: 'city',         label: 'City',              autocomplete: ['address-level2'],                   required: false },
      { key: 'state',        label: 'State / Province',  autocomplete: ['address-level1'],                   required: false },
      { key: 'zip',          label: 'ZIP / Postal Code', autocomplete: ['postal-code'],                      required: false },
      { key: 'country',      label: 'Country',           autocomplete: ['country', 'country-name'],          required: false },
    ],
    editorSections: [
      {
        title: 'Name', colorClass: 'blue',
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
        fields: ['firstName', 'lastName'],
      },
      {
        title: 'Contact', colorClass: 'green',
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
        fields: ['email', 'phone', 'company'],
      },
      {
        title: 'Address', colorClass: 'amber',
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
        fields: ['addressLine1', 'addressLine2', 'city', 'state', 'zip', 'country'],
      },
    ],
    editorFieldRows: [
      ['firstName', 'lastName'],
      ['email', 'phone'],
      ['city', 'state'],
      ['zip', 'country'],
    ],
    detectionKeys: [
      'addressLine1', 'addressLine2', 'city', 'state', 'zip', 'country',
      'firstName', 'lastName', 'phone', 'email',
    ],
    detectionThreshold: 3,
    buildSummary(p: Profile): string {
      const parts: string[] = [];
      if (p.firstName || p.lastName) {
        parts.push([p.firstName, p.lastName].filter(Boolean).join(' '));
      }
      if (p.email) parts.push(p.email);
      if (p.city) parts.push(p.city);
      return parts.join(' \u2022 ') || 'Empty profile';
    },
  },

  login: {
    key: 'login',
    label: 'Login',
    icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    badgeColor: '#3b82f6',
    fields: [
      { key: 'username', label: 'Username', autocomplete: ['username'],         required: false },
      { key: 'email',    label: 'Email',    autocomplete: ['email'],            required: false },
      { key: 'password', label: 'Password', autocomplete: ['current-password'], required: false, sensitive: true },
    ],
    editorSections: [
      {
        title: 'Credentials', colorClass: 'blue',
        icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
        fields: ['username', 'email', 'password'],
      },
    ],
    editorFieldRows: [
      ['username', 'email'],
    ],
    detectionKeys: ['username', 'email', 'password'],
    detectionThreshold: 2,
    buildSummary(p: Profile): string {
      return p.username || p.email || 'Empty profile';
    },
  },
};

// ── Helpers ────────────────────────────────────────────────────────

export function getFormType(typeKey: string): FormTypeDef {
  return FORM_TYPES[typeKey] || FORM_TYPES.address;
}

export function getAllFieldKeys(typeKey: string): string[] {
  return getFormType(typeKey).fields.map((f: FieldDef) => f.key);
}

export function getFormTypeKeys(): string[] {
  return Object.keys(FORM_TYPES);
}

export function getFieldDef(typeKey: string, fieldKey: string): FieldDef | null {
  return getFormType(typeKey).fields.find((f: FieldDef) => f.key === fieldKey) || null;
}

export const DEFAULT_FORM_TYPE = 'address';

// ── Settings & Storage Keys ────────────────────────────────────────

export const DEFAULT_SETTINGS: Settings = {
  listenToForms: false,
};

export const STORAGE_KEYS = {
  PROFILES: 'profiles',
  SETTINGS: 'settings',
} as const;

// Country code → name map for select matching
export const COUNTRY_MAP: Record<string, string> = {
  US: 'United States', CA: 'Canada', GB: 'United Kingdom', UK: 'United Kingdom',
  AU: 'Australia', DE: 'Germany', FR: 'France', JP: 'Japan', CN: 'China',
  IN: 'India', BR: 'Brazil', MX: 'Mexico', IT: 'Italy', ES: 'Spain',
  NL: 'Netherlands', SE: 'Sweden', NO: 'Norway', DK: 'Denmark', FI: 'Finland',
  NZ: 'New Zealand', IE: 'Ireland', CH: 'Switzerland', AT: 'Austria',
  BE: 'Belgium', PT: 'Portugal', PL: 'Poland', CZ: 'Czech Republic',
};
