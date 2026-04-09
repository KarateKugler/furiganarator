const toggle = document.getElementById("toggle");
const hoverToggle = document.getElementById("hoverToggle");

function sendToTab(msg) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, msg).catch(() => {});
    }
  });
}

// Load initial state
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
