import { FillerStorage } from '../lib/storage';

document.addEventListener('DOMContentLoaded', init);

async function init(): Promise<void> {
  const toggle = document.getElementById('toggle-listen') as HTMLInputElement;
  const settings = await FillerStorage.getSettings();

  toggle.checked = !!settings.listenToForms;

  toggle.addEventListener('change', async () => {
    await FillerStorage.updateSettings({ listenToForms: toggle.checked });
  });
}
