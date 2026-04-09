/**
 * Furigana Injector — Background Service Worker
 */

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ furiganaEnabled: true });
});
