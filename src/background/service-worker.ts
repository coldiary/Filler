// Filler — Background Service Worker (MV3)
// Routes messages between popup, content scripts, and save-prompt.

import { MESSAGE_TYPES } from '../types';
import { FillerStorage } from '../lib/storage';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case MESSAGE_TYPES.FORM_SUBMITTED:
      if (!message.data || typeof message.data !== 'object' || typeof message.formType !== 'string') break;
      handleFormSubmitted(message.data, message.formType, sender.tab);
      break;

    case MESSAGE_TYPES.SAVE_PROFILE:
      if (!message.profile || typeof message.profile !== 'object') break;
      FillerStorage.saveProfile(message.profile).then(sendResponse);
      return true; // async response

    case MESSAGE_TYPES.GET_PROFILES:
      FillerStorage.getProfiles().then(sendResponse);
      return true;

    case MESSAGE_TYPES.GET_SETTINGS:
      FillerStorage.getSettings().then(sendResponse);
      return true;
  }
});

async function handleFormSubmitted(
  extractedData: Record<string, string>,
  formType: string,
  tab: chrome.tabs.Tab | undefined
): Promise<void> {
  if (!tab?.id) return;

  try {
    // Inject the save-prompt into the page (constants first for metadata access)
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ['save-prompt/save-prompt.css'],
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['save-prompt/save-prompt.js'],
    });

    // Send the extracted data to the injected script (after injection completes)
    chrome.tabs.sendMessage(tab.id, {
      type: MESSAGE_TYPES.SHOW_SAVE_PROMPT,
      data: extractedData,
      formType: formType || 'address',
    });
  } catch (err) {
    console.error('[Filler] Failed to inject save prompt:', err);
  }
}
