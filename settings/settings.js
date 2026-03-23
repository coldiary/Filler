document.addEventListener('DOMContentLoaded', init);

async function init() {
  const toggle = document.getElementById('toggle-listen');
  const settings = await FillerStorage.getSettings();

  toggle.checked = !!settings.listenToForms;

  toggle.addEventListener('change', async () => {
    await FillerStorage.updateSettings({ listenToForms: toggle.checked });
  });
}
