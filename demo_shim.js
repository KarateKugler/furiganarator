(() => {
  const store = {
    furiganaEnabled: true,
    hoverEnabled: true
  };

  const messageListeners = [];

  function normalizeKeys(keys) {
    if (Array.isArray(keys)) return keys;
    if (typeof keys === "string") return [keys];
    if (keys && typeof keys === "object") return Object.keys(keys);
    return Object.keys(store);
  }

  function resolveValues(keys) {
    const result = {};
    for (const key of normalizeKeys(keys)) {
      if (Object.prototype.hasOwnProperty.call(store, key)) {
        result[key] = store[key];
      }
    }
    return result;
  }

  window.chrome = window.chrome || {};
  chrome.storage = chrome.storage || {};
  chrome.storage.local = {
    get(keys, callback) {
      callback(resolveValues(keys));
    },
    set(values, callback) {
      Object.assign(store, values);
      callback?.();
    }
  };

  chrome.runtime = chrome.runtime || {};
  chrome.runtime.lastError = null;
  chrome.runtime.onMessage = {
    addListener(listener) {
      messageListeners.push(listener);
    }
  };

  chrome.runtime.sendMessage = (message, callback) => {
    let responsePayload;
    for (const listener of messageListeners) {
      listener(message, { id: "demo-page" }, (response) => {
        responsePayload = response;
      });
    }

    callback?.(responsePayload);
    return Promise.resolve(responsePayload);
  };
})();
