document.addEventListener('DOMContentLoaded', init);

const FIELD_KEYS = [
  'label', 'firstName', 'lastName', 'email', 'phone', 'company',
  'addressLine1', 'addressLine2', 'city', 'state', 'zip', 'country',
];

let editingId = null;

async function init() {
  const params = new URLSearchParams(window.location.search);
  editingId = params.get('id');

  if (editingId) {
    document.getElementById('page-title').textContent = 'Edit Profile';
    document.getElementById('page-subtitle').textContent = 'Update your autofill profile details.';
    const profile = await FillerStorage.getProfile(editingId);
    if (profile) {
      populateForm(profile);
    }
  }

  document.getElementById('profile-form').addEventListener('submit', onSubmit);
  document.getElementById('btn-cancel').addEventListener('click', () => window.close());
}

function populateForm(profile) {
  for (const key of FIELD_KEYS) {
    const input = document.getElementById(`field-${key}`);
    if (input && profile[key]) {
      input.value = profile[key];
    }
  }
}

async function onSubmit(e) {
  e.preventDefault();

  const profile = {};
  for (const key of FIELD_KEYS) {
    const input = document.getElementById(`field-${key}`);
    if (input) {
      profile[key] = input.value.trim();
    }
  }

  if (!profile.label) {
    alert('Profile label is required.');
    return;
  }

  if (editingId) {
    profile.id = editingId;
    // Preserve original creation date
    const existing = await FillerStorage.getProfile(editingId);
    if (existing) {
      profile.createdAt = existing.createdAt;
    }
  }

  await FillerStorage.saveProfile(profile);
  window.close();
}
