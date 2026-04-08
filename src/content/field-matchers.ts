import type { FieldMatcher, ExtractionResult } from '../types';
import { FORM_TYPES, getFormType } from '../lib/constants';

// ── Field Matching Heuristics ──────────────────────────────────────
// Scores DOM elements against profile field keys to find the best match.

const FIELD_MATCHERS: Record<string, FieldMatcher> = {
  firstName: {
    autocomplete: ['given-name'],
    namePatterns: [/first.?name/i, /fname/i, /given.?name/i, /prenom/i],
    idPatterns:   [/first.?name/i, /fname/i, /given.?name/i],
    labelPatterns: [/first\s*name/i, /given\s*name/i, /pr[eé]nom/i],
    placeholderPatterns: [/first\s*name/i, /given\s*name/i],
  },
  lastName: {
    autocomplete: ['family-name'],
    namePatterns: [/last.?name/i, /lname/i, /family.?name/i, /surname/i],
    idPatterns:   [/last.?name/i, /lname/i, /family.?name/i, /surname/i],
    labelPatterns: [/last\s*name/i, /family\s*name/i, /surname/i],
    placeholderPatterns: [/last\s*name/i, /family\s*name/i, /surname/i],
  },
  email: {
    autocomplete: ['email'],
    namePatterns: [/e?.?mail/i],
    idPatterns:   [/e?.?mail/i],
    labelPatterns: [/e[-\s]?mail/i],
    placeholderPatterns: [/e[-\s]?mail/i],
    typeMatch: 'email',
  },
  phone: {
    autocomplete: ['tel', 'tel-national'],
    namePatterns: [/phone/i, /tel(?:ephone)?/i, /mobile/i, /cell/i],
    idPatterns:   [/phone/i, /tel(?:ephone)?/i, /mobile/i, /cell/i],
    labelPatterns: [/phone/i, /telephone/i, /mobile/i],
    placeholderPatterns: [/phone/i, /telephone/i, /mobile/i],
    typeMatch: 'tel',
  },
  company: {
    autocomplete: ['organization'],
    namePatterns: [/company/i, /org(?:anization)?/i, /business/i, /enterprise/i],
    idPatterns:   [/company/i, /org(?:anization)?/i, /business/i],
    labelPatterns: [/company/i, /organization/i, /business/i],
    placeholderPatterns: [/company/i, /organization/i],
  },
  addressLine1: {
    autocomplete: ['address-line1', 'street-address'],
    namePatterns: [/address.?1/i, /street/i, /addr1/i, /address(?!.*2)/i],
    idPatterns:   [/address.?1/i, /street/i, /addr1/i],
    labelPatterns: [/address\s*(line\s*)?1/i, /street\s*address/i, /^address$/i],
    placeholderPatterns: [/address\s*1/i, /street/i, /^address$/i],
  },
  addressLine2: {
    autocomplete: ['address-line2'],
    namePatterns: [/address.?2/i, /addr2/i, /apt/i, /suite/i, /unit/i],
    idPatterns:   [/address.?2/i, /addr2/i, /apt/i, /suite/i],
    labelPatterns: [/address\s*(line\s*)?2/i, /apt/i, /suite/i, /unit/i],
    placeholderPatterns: [/address\s*2/i, /apt/i, /suite/i, /unit/i],
  },
  city: {
    autocomplete: ['address-level2'],
    namePatterns: [/city/i, /town/i, /locality/i, /ville/i],
    idPatterns:   [/city/i, /town/i, /locality/i],
    labelPatterns: [/city/i, /town/i, /locality/i],
    placeholderPatterns: [/city/i, /town/i],
  },
  state: {
    autocomplete: ['address-level1'],
    namePatterns: [/state/i, /province/i, /region/i],
    idPatterns:   [/state/i, /province/i, /region/i],
    labelPatterns: [/state/i, /province/i, /region/i],
    placeholderPatterns: [/state/i, /province/i, /region/i],
  },
  zip: {
    autocomplete: ['postal-code'],
    namePatterns: [/zip/i, /postal/i, /postcode/i, /post.?code/i],
    idPatterns:   [/zip/i, /postal/i, /postcode/i],
    labelPatterns: [/zip/i, /postal\s*code/i, /post\s*code/i],
    placeholderPatterns: [/zip/i, /postal/i, /postcode/i],
  },
  country: {
    autocomplete: ['country', 'country-name'],
    namePatterns: [/country/i, /pays/i, /nation/i],
    idPatterns:   [/country/i, /pays/i],
    labelPatterns: [/country/i],
    placeholderPatterns: [/country/i],
  },
  // ── Login-specific matchers ──────────────────────────────
  username: {
    autocomplete: ['username'],
    namePatterns: [/user.?name/i, /login/i, /userid/i, /user.?id/i],
    idPatterns:   [/user.?name/i, /login/i, /userid/i, /user.?id/i],
    labelPatterns: [/user\s*name/i, /login/i, /user\s*id/i],
    placeholderPatterns: [/user\s*name/i, /login/i],
  },
  password: {
    autocomplete: ['current-password', 'new-password'],
    namePatterns: [/pass(?:word)?/i, /pwd/i],
    idPatterns:   [/pass(?:word)?/i, /pwd/i],
    labelPatterns: [/password/i],
    placeholderPatterns: [/password/i],
    typeMatch: 'password',
  },
};

/** Get the label text associated with an input element. */
function getLabelText(el: HTMLElement): string {
  // Via for/id
  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label) return label.textContent?.trim() || '';
  }
  // Via containment
  const parent = el.closest('label');
  if (parent) return parent.textContent?.trim() || '';
  return '';
}

/** Score an element against a single field matcher. */
function scoreElement(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, matcher: FieldMatcher): number {
  let score = 0;

  // 1. Autocomplete attribute (100 pts)
  const ac = (el.getAttribute('autocomplete') || '').toLowerCase().trim();
  if (ac && matcher.autocomplete?.some(a => ac === a || ac.endsWith(' ' + a))) {
    score += 100;
  }

  // 2. name attribute (60 pts)
  const name = el.getAttribute('name') || '';
  if (name && matcher.namePatterns?.some(p => p.test(name))) {
    score += 60;
  }

  // 3. id attribute (50 pts)
  const id = el.id || '';
  if (id && matcher.idPatterns?.some(p => p.test(id))) {
    score += 50;
  }

  // 4. type attribute (40 pts)
  if (matcher.typeMatch && (el as HTMLInputElement).type === matcher.typeMatch) {
    score += 40;
  }

  // 5. Label text (30 pts)
  const labelText = getLabelText(el);
  if (labelText && matcher.labelPatterns?.some(p => p.test(labelText))) {
    score += 30;
  }

  // 6. Placeholder (20 pts)
  const placeholder = el.getAttribute('placeholder') || '';
  if (placeholder && matcher.placeholderPatterns?.some(p => p.test(placeholder))) {
    score += 20;
  }

  // 7. aria-label (15 pts)
  const ariaLabel = el.getAttribute('aria-label') || '';
  if (ariaLabel && (matcher.labelPatterns || []).some(p => p.test(ariaLabel))) {
    score += 15;
  }

  return score;
}

type FormElement = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/**
 * Find the best DOM element for each profile field key.
 * Returns a Map of fieldKey -> element.
 */
export function findFieldMappings(root: Element | Document, typeKey?: string): Map<string, FormElement> {
  const container = root || document;
  const inputs = container.querySelectorAll<FormElement>('input, select, textarea');
  const visible = Array.from(inputs).filter(el => {
    return (el as HTMLElement).offsetParent !== null || (el as HTMLInputElement).type === 'hidden';
  });

  // Determine which field keys to match
  let allowedKeys: Set<string> | null = null;
  if (typeKey) {
    const formType = getFormType(typeKey);
    allowedKeys = new Set(formType.fields.map(f => f.key));
  }

  // Build a scored list
  const scored: Array<{ fieldKey: string; element: FormElement; score: number }> = [];
  for (const [fieldKey, matcher] of Object.entries(FIELD_MATCHERS)) {
    if (allowedKeys && !allowedKeys.has(fieldKey)) continue;
    for (const el of visible) {
      if ((el as HTMLInputElement).type === 'hidden' ||
          (el as HTMLInputElement).type === 'submit' ||
          (el as HTMLInputElement).type === 'button') continue;
      const score = scoreElement(el, matcher);
      if (score > 0) {
        scored.push({ fieldKey, element: el, score });
      }
    }
  }

  // Sort by descending score
  scored.sort((a, b) => b.score - a.score);

  // Greedy assignment: each element -> 1 field, each field -> 1 element
  const fieldToElement = new Map<string, FormElement>();
  const assignedElements = new Set<FormElement>();

  for (const { fieldKey, element } of scored) {
    if (fieldToElement.has(fieldKey)) continue;
    if (assignedElements.has(element)) continue;
    fieldToElement.set(fieldKey, element);
    assignedElements.add(element);
  }

  return fieldToElement;
}

/**
 * Extract a partial profile from form fields and detect the form type.
 */
export function extractProfileFromForm(formEl: HTMLFormElement): ExtractionResult {
  // Run all matchers (no type filter) to get full field mapping
  const mappings = findFieldMappings(formEl);
  const allData: Record<string, string> = {};

  for (const [fieldKey, el] of mappings) {
    const value = el.value?.trim();
    if (value) {
      allData[fieldKey] = value;
    }
  }

  // For each registered type, count how many detection keys matched with non-empty values
  let bestType: string | null = null;
  let bestRatio = 0;

  for (const [typeKey, typeDef] of Object.entries(FORM_TYPES)) {
    let matchCount = 0;
    for (const key of typeDef.detectionKeys) {
      if (allData[key]) matchCount++;
    }
    if (matchCount < typeDef.detectionThreshold) continue;
    const ratio = matchCount / typeDef.detectionKeys.length;
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestType = typeKey;
    }
  }

  if (!bestType) {
    return { profileData: allData, detectedType: null };
  }

  // Filter profileData to only the detected type's field keys
  const typeFields = new Set(FORM_TYPES[bestType].fields.map(f => f.key));
  const profileData: Record<string, string> = {};
  for (const [key, val] of Object.entries(allData)) {
    if (typeFields.has(key)) {
      profileData[key] = val;
    }
  }

  return { profileData, detectedType: bestType };
}
