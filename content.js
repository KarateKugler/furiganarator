/**
 * Furigana Injector — Content Script
 * Walks the DOM and adds ruby annotations for kanji.
 */

(() => {
  "use strict";

  // Tags we should never touch
  const SKIP_TAGS = new Set([
    "SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT",
    "CODE", "PRE", "KBD", "SAMP", "VAR", "RUBY", "RT", "RP",
    "SVG", "MATH", "CANVAS", "VIDEO", "AUDIO", "IFRAME", "OBJECT",
    "EMBED", "APPLET", "HEAD", "TITLE", "META", "LINK"
  ]);

  // Attribute to mark nodes we've already processed
  const PROCESSED = "data-furigana-processed";

  let enabled = true;
  let observer = null;

  /**
   * Process a single text node: replace it with a fragment containing
   * ruby-annotated kanji and plain text spans.
   */
  function processTextNode(textNode) {
    const text = textNode.textContent;
    if (!text || !FuriganaTokenizer.containsKanji(text)) return;

    const parent = textNode.parentNode;
    if (!parent || parent.closest("[" + PROCESSED + "]")) return;
    if (parent.tagName === "RT" || parent.tagName === "RP" || parent.tagName === "RUBY") return;

    const tokens = FuriganaTokenizer.tokenize(text);

    // If no readings found at all, skip
    if (!tokens.some(t => t.reading)) return;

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

    // Mark the parent so we don't reprocess
    parent.setAttribute(PROCESSED, "1");

    // Add line-height class to parent for ruby spacing
    if (!parent.classList.contains("furigana-active")) {
      parent.classList.add("furigana-active");
    }

    parent.replaceChild(frag, textNode);
  }

  /**
   * Walk a subtree and process all text nodes containing kanji.
   */
  function walkAndProcess(root) {
    if (!enabled) return;

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentNode;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
          if (parent.closest("[" + PROCESSED + "]")) return NodeFilter.FILTER_REJECT;
          if (parent.isContentEditable) return NodeFilter.FILTER_REJECT;
          if (!FuriganaTokenizer.containsKanji(node.textContent)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    // Process in batches to avoid blocking the main thread
    let idx = 0;
    const BATCH = 50;

    function processBatch() {
      const end = Math.min(idx + BATCH, nodes.length);
      for (; idx < end; idx++) {
        try {
          processTextNode(nodes[idx]);
        } catch (e) {
          // Silently skip nodes that error (removed from DOM, etc.)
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

  /**
   * Set up a MutationObserver to handle dynamically added content.
   */
  function startObserver() {
    if (observer) return;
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

  /**
   * Toggle furigana visibility without removing the ruby elements.
   */
  function setVisible(visible) {
    document.querySelectorAll("ruby.furigana-ruby").forEach(ruby => {
      ruby.classList.toggle("furigana-hidden", !visible);
    });
  }

  /**
   * Listen for messages from popup/background.
   */
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === "toggle") {
      enabled = msg.enabled;
      setVisible(enabled);
      if (enabled) {
        walkAndProcess(document.body);
        startObserver();
      }
      sendResponse({ ok: true });
    } else if (msg.action === "toggleHover") {
      // Dispatch custom event for hover.js to pick up
      document.dispatchEvent(new CustomEvent("furigana-hover-toggle", {
        detail: { enabled: msg.enabled }
      }));
      sendResponse({ ok: true });
    } else if (msg.action === "getStatus") {
      sendResponse({ enabled });
    }
  });

  // Load saved state
  chrome.storage.local.get(["furiganaEnabled"], (result) => {
    enabled = result.furiganaEnabled !== false; // default on
    if (enabled) {
      walkAndProcess(document.body);
      startObserver();
    }
  });
})();
