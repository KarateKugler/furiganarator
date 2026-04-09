/**
 * Furigana Injector - Content Script
 * Walks the DOM and adds ruby annotations for kanji.
 */

(() => {
  "use strict";

  const SKIP_TAGS = new Set([
    "SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT",
    "CODE", "PRE", "KBD", "SAMP", "VAR", "RUBY", "RT", "RP",
    "SVG", "MATH", "CANVAS", "VIDEO", "AUDIO", "IFRAME", "OBJECT",
    "EMBED", "APPLET", "HEAD", "TITLE", "META", "LINK"
  ]);

  let enabled = true;
  let observer = null;

  function processTextNode(textNode) {
    const text = textNode.textContent;
    if (!text || !FuriganaTokenizer.containsKanji(text)) return;

    const parent = textNode.parentNode;
    if (!parent) return;
    if (parent.tagName === "RT" || parent.tagName === "RP" || parent.tagName === "RUBY") return;
    if (parent.isContentEditable || SKIP_TAGS.has(parent.tagName)) return;
    if (parent.closest("ruby")) return;

    const tokens = FuriganaTokenizer.tokenize(text);
    if (!tokens.some((token) => token.reading)) return;

    const frag = document.createDocumentFragment();
    for (const token of tokens) {
      if (token.reading) {
        const ruby = document.createElement("ruby");
        ruby.className = "furigana-ruby";
        ruby.textContent = token.text;

        const rt = document.createElement("rt");
        rt.textContent = token.reading;
        ruby.appendChild(rt);
        frag.appendChild(ruby);
      } else {
        frag.appendChild(document.createTextNode(token.text));
      }
    }

    if (parent.classList && !parent.classList.contains("furigana-active")) {
      parent.classList.add("furigana-active");
    }

    parent.replaceChild(frag, textNode);
  }

  function walkAndProcess(root) {
    if (!enabled || !root) return;

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentNode;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
          if (parent.isContentEditable) return NodeFilter.FILTER_REJECT;
          if (parent.closest("ruby")) return NodeFilter.FILTER_REJECT;
          if (!FuriganaTokenizer.containsKanji(node.textContent)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }

    let idx = 0;
    const batchSize = 50;

    function processBatch() {
      const end = Math.min(idx + batchSize, nodes.length);
      for (; idx < end; idx++) {
        try {
          processTextNode(nodes[idx]);
        } catch {
          // Ignore text nodes that disappeared while batching.
        }
      }

      if (idx < nodes.length) {
        requestAnimationFrame(processBatch);
      }
    }

    if (nodes.length > 0) {
      requestAnimationFrame(processBatch);
    }
  }

  function startObserver() {
    if (observer || !document.body) return;

    observer = new MutationObserver((mutations) => {
      if (!enabled) return;

      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE && !SKIP_TAGS.has(node.tagName)) {
            walkAndProcess(node);
          } else if (node.nodeType === Node.TEXT_NODE) {
            processTextNode(node);
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function setVisible(visible) {
    document.querySelectorAll("ruby.furigana-ruby").forEach((ruby) => {
      ruby.classList.toggle("furigana-hidden", !visible);
    });
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === "toggle") {
      enabled = msg.enabled;
      setVisible(enabled);

      if (enabled && document.body) {
        walkAndProcess(document.body);
        startObserver();
      }

      sendResponse({ ok: true });
    } else if (msg.action === "toggleHover") {
      document.dispatchEvent(new CustomEvent("furigana-hover-toggle", {
        detail: { enabled: msg.enabled }
      }));
      sendResponse({ ok: true });
    } else if (msg.action === "getStatus") {
      sendResponse({ enabled });
    }
  });

  chrome.storage.local.get(["furiganaEnabled"], (result) => {
    enabled = result.furiganaEnabled !== false;

    if (enabled && document.body) {
      walkAndProcess(document.body);
      startObserver();
    }
  });
})();
