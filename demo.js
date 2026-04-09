(() => {
  const furiganaToggle = document.getElementById("demo-furigana-toggle");
  const hoverToggle = document.getElementById("demo-hover-toggle");

  function syncToggleState() {
    chrome.storage.local.get(["furiganaEnabled", "hoverEnabled"], (result) => {
      furiganaToggle.checked = result.furiganaEnabled !== false;
      hoverToggle.checked = result.hoverEnabled !== false;
    });
  }

  furiganaToggle.addEventListener("change", () => {
    const enabled = furiganaToggle.checked;
    chrome.storage.local.set({ furiganaEnabled: enabled }, () => {
      chrome.runtime.sendMessage({ action: "toggle", enabled });
    });
  });

  hoverToggle.addEventListener("change", () => {
    const enabled = hoverToggle.checked;
    chrome.storage.local.set({ hoverEnabled: enabled }, () => {
      chrome.runtime.sendMessage({ action: "toggleHover", enabled });
    });
  });

  syncToggleState();
})();
