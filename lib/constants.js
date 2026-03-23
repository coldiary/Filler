const PROFILE_FIELDS = [
  { key: 'label',        label: 'Profile Label',   autocomplete: [],                              required: true },
  { key: 'firstName',    label: 'First Name',       autocomplete: ['given-name'],                  required: false },
  { key: 'lastName',     label: 'Last Name',        autocomplete: ['family-name'],                 required: false },
  { key: 'email',        label: 'Email',            autocomplete: ['email'],                       required: false },
  { key: 'phone',        label: 'Phone',            autocomplete: ['tel', 'tel-national'],         required: false },
  { key: 'company',      label: 'Company',          autocomplete: ['organization'],                required: false },
  { key: 'addressLine1', label: 'Address Line 1',   autocomplete: ['address-line1', 'street-address'], required: false },
  { key: 'addressLine2', label: 'Address Line 2',   autocomplete: ['address-line2'],               required: false },
  { key: 'city',         label: 'City',             autocomplete: ['address-level2'],              required: false },
  { key: 'state',        label: 'State / Province', autocomplete: ['address-level1'],              required: false },
  { key: 'zip',          label: 'ZIP / Postal Code',autocomplete: ['postal-code'],                 required: false },
  { key: 'country',      label: 'Country',          autocomplete: ['country', 'country-name'],     required: false },
];

const FILLABLE_FIELDS = PROFILE_FIELDS.filter(f => f.key !== 'label');

const ADDRESS_FIELD_KEYS = [
  'addressLine1', 'addressLine2', 'city', 'state', 'zip', 'country',
  'firstName', 'lastName', 'email', 'phone', 'company',
];

const DEFAULT_SETTINGS = {
  listenToForms: false,
};

const STORAGE_KEYS = {
  PROFILES: 'profiles',
  SETTINGS: 'settings',
};

// Country code → name map for select matching
const COUNTRY_MAP = {
  US: 'United States', CA: 'Canada', GB: 'United Kingdom', UK: 'United Kingdom',
  AU: 'Australia', DE: 'Germany', FR: 'France', JP: 'Japan', CN: 'China',
  IN: 'India', BR: 'Brazil', MX: 'Mexico', IT: 'Italy', ES: 'Spain',
  NL: 'Netherlands', SE: 'Sweden', NO: 'Norway', DK: 'Denmark', FI: 'Finland',
  NZ: 'New Zealand', IE: 'Ireland', CH: 'Switzerland', AT: 'Austria',
  BE: 'Belgium', PT: 'Portugal', PL: 'Poland', CZ: 'Czech Republic',
};

// Make available in both content script and module contexts
if (typeof globalThis !== 'undefined') {
  globalThis.FILLER_CONSTANTS = {
    PROFILE_FIELDS,
    FILLABLE_FIELDS,
    ADDRESS_FIELD_KEYS,
    DEFAULT_SETTINGS,
    STORAGE_KEYS,
    COUNTRY_MAP,
  };
}
