// Filler — Background Service Worker (MV3)
// Routes messages between popup, content scripts, and save-prompt.

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'FORM_SUBMITTED':
      handleFormSubmitted(message.data, sender.tab);
      break;

    case 'SAVE_PROFILE':
      handleSaveProfile(message.profile).then(sendResponse);
      return true; // async response

    case 'GET_PROFILES':
      chrome.storage.local.get('profiles').then(({ profiles }) => {
        sendResponse(profiles || {});
      });
      return true;

    case 'GET_SETTINGS':
      chrome.storage.local.get('settings').then(({ settings }) => {
        sendResponse(settings || { listenToForms: false });
      });
      return true;
  }
});

async function handleFormSubmitted(extractedData, tab) {
  if (!tab?.id) return;

  try {
    // Inject the save-prompt into the page
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ['save-prompt/save-prompt.css'],
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['save-prompt/save-prompt.js'],
    });

    // Send the extracted data to the injected script
    setTimeout(() => {
      chrome.tabs.sendMessage(tab.id, {
        type: 'SHOW_SAVE_PROMPT',
        data: extractedData,
      });
    }, 100);
  } catch (err) {
    console.error('[Filler] Failed to inject save prompt:', err);
  }
}

async function handleSaveProfile(profile) {
  const { profiles } = await chrome.storage.local.get('profiles');
  const all = profiles || {};
  const now = new Date().toISOString();

  if (!profile.id) {
    profile.id = crypto.randomUUID();
    profile.createdAt = now;
  }
  profile.updatedAt = now;
  all[profile.id] = profile;

  await chrome.storage.local.set({ profiles: all });
  return profile;
}
