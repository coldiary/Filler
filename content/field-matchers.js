// Filler — Field Matching Heuristics
// Scores DOM elements against profile field keys to find the best match.

const FIELD_MATCHERS = {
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
    labelPatterns: [/e[\-\s]?mail/i],
    placeholderPatterns: [/e[\-\s]?mail/i],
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
};

/**
 * Get the label text associated with an input element.
 */
function _getLabelText(el) {
  // Via for/id
  if (el.id) {
    const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label) return label.textContent.trim();
  }
  // Via containment
  const parent = el.closest('label');
  if (parent) return parent.textContent.trim();
  return '';
}

/**
 * Score an element against a single field matcher.
 */
function _scoreElement(el, matcher) {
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
  if (matcher.typeMatch && el.type === matcher.typeMatch) {
    score += 40;
  }

  // 5. Label text (30 pts)
  const labelText = _getLabelText(el);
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

/**
 * Find the best DOM element for each profile field key.
 * Returns a Map of fieldKey → element.
 * @param {Element} [root=document] — scope to search within
 */
function findFieldMappings(root) {
  root = root || document;
  const inputs = root.querySelectorAll('input, select, textarea');
  const visible = Array.from(inputs).filter(el => {
    return el.offsetParent !== null || el.type === 'hidden';
  });

  // Build a scored list: [{ fieldKey, element, score }]
  const scored = [];
  for (const [fieldKey, matcher] of Object.entries(FIELD_MATCHERS)) {
    for (const el of visible) {
      if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') continue;
      const score = _scoreElement(el, matcher);
      if (score > 0) {
        scored.push({ fieldKey, element: el, score });
      }
    }
  }

  // Sort by descending score
  scored.sort((a, b) => b.score - a.score);

  // Greedy assignment: each element → 1 field, each field → 1 element
  const fieldToElement = new Map();
  const assignedElements = new Set();

  for (const { fieldKey, element, score } of scored) {
    if (fieldToElement.has(fieldKey)) continue;
    if (assignedElements.has(element)) continue;
    fieldToElement.set(fieldKey, element);
    assignedElements.add(element);
  }

  return fieldToElement;
}

/**
 * Extract a partial profile from form fields.
 * Returns { profileData, addressFieldCount }.
 */
function extractProfileFromForm(formEl) {
  const mappings = findFieldMappings(formEl);
  const profileData = {};
  let addressFieldCount = 0;

  const addressKeys = new Set([
    'addressLine1', 'addressLine2', 'city', 'state', 'zip', 'country',
    'firstName', 'lastName', 'phone', 'email',
  ]);

  for (const [fieldKey, el] of mappings) {
    const value = el.value?.trim();
    if (value) {
      profileData[fieldKey] = value;
      if (addressKeys.has(fieldKey)) addressFieldCount++;
    }
  }

  return { profileData, addressFieldCount };
}

// Expose globally for other content scripts
if (typeof globalThis !== 'undefined') {
  globalThis.FillerFieldMatchers = {
    FIELD_MATCHERS,
    findFieldMappings,
    extractProfileFromForm,
  };
}
