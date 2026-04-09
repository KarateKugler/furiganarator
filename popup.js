const toggle = document.getElementById("toggle");
const hoverToggle = document.getElementById("hoverToggle");

function sendToTab(message) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (!activeTab?.id) return;

    chrome.tabs.sendMessage(activeTab.id, message, () => {
      void chrome.runtime.lastError;
    });
  });
}

chrome.storage.local.get(["furiganaEnabled", "hoverEnabled"], (result) => {
  toggle.checked = result.furiganaEnabled !== false;
  hoverToggle.checked = result.hoverEnabled !== false;
});

toggle.addEventListener("change", () => {
  const enabled = toggle.checked;
  chrome.storage.local.set({ furiganaEnabled: enabled });
  sendToTab({ action: "toggle", enabled });
});

hoverToggle.addEventListener("change", () => {
  const enabled = hoverToggle.checked;
  chrome.storage.local.set({ hoverEnabled: enabled });
  sendToTab({ action: "toggleHover", enabled });
});
