// ── Field & Form Type Definitions ──────────────────────────────────

/** Field definition within a form type */
export interface FieldDef {
  key: string;
  label: string;
  autocomplete: string[];
  required: boolean;
  sensitive?: boolean;
}

/** Editor section layout */
export interface EditorSection {
  title: string;
  colorClass: string;
  icon: string;
  fields: string[];
}

/** Form type registry entry */
export interface FormTypeDef {
  key: string;
  label: string;
  icon: string;
  badgeColor: string;
  fields: FieldDef[];
  editorSections: EditorSection[];
  editorFieldRows: string[][];
  detectionKeys: string[];
  detectionThreshold: number;
  buildSummary: (profile: Profile) => string;
}

// ── Profile & Settings ─────────────────────────────────────────────

/** Profile data stored in chrome.storage */
export interface Profile {
  id: string;
  type: string;
  label: string;
  createdAt: string;
  updatedAt: string;
  /** Dynamic field values (firstName, lastName, email, etc.) */
  [key: string]: string | undefined;
}

/** Settings stored in chrome.storage */
export interface Settings {
  listenToForms: boolean;
}

// ── Field Matching ─────────────────────────────────────────────────

/** Field matcher definition for heuristic scoring */
export interface FieldMatcher {
  autocomplete: string[];
  namePatterns: RegExp[];
  idPatterns: RegExp[];
  labelPatterns: RegExp[];
  placeholderPatterns: RegExp[];
  typeMatch?: string;
}

/** Extraction result from form-listener */
export interface ExtractionResult {
  profileData: Record<string, string>;
  detectedType: string | null;
}

// ── Messages ───────────────────────────────────────────────────────

/** All message type constants */
export const MESSAGE_TYPES = {
  AUTOFILL: 'AUTOFILL',
  FORM_SUBMITTED: 'FORM_SUBMITTED',
  SAVE_PROFILE: 'SAVE_PROFILE',
  SHOW_SAVE_PROMPT: 'SHOW_SAVE_PROMPT',
  GET_PROFILES: 'GET_PROFILES',
  GET_SETTINGS: 'GET_SETTINGS',
} as const;

export type MessageType = (typeof MESSAGE_TYPES)[keyof typeof MESSAGE_TYPES];

/** Discriminated union of all extension messages */
export type FillerMessage =
  | { type: typeof MESSAGE_TYPES.AUTOFILL; profile: Profile }
  | { type: typeof MESSAGE_TYPES.FORM_SUBMITTED; data: Record<string, string>; formType: string }
  | { type: typeof MESSAGE_TYPES.SAVE_PROFILE; profile: Partial<Profile> }
  | { type: typeof MESSAGE_TYPES.SHOW_SAVE_PROMPT; data: Record<string, string>; formType: string }
  | { type: typeof MESSAGE_TYPES.GET_PROFILES }
  | { type: typeof MESSAGE_TYPES.GET_SETTINGS };
