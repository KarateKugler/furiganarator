/**
 * Furigana Hover Tooltip
 * Shows detailed info (reading, translation, pitch accent) on hover over annotated kanji.
 */

(() => {
  "use strict";

  const SMALL_KANA = "ゃゅょャュョぁぃぅぇぉっッァィゥェォ";

  let tooltip = null;
  let hideTimer = null;
  let activeRuby = null;
  let rafId = 0;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => {
      switch (char) {
        case "&":
          return "&amp;";
        case "<":
          return "&lt;";
        case ">":
          return "&gt;";
        case '"':
          return "&quot;";
        case "'":
          return "&#39;";
        default:
          return char;
      }
    });
  }

  function ensureTooltip() {
    if (tooltip) return tooltip;

    tooltip = document.createElement("div");
    tooltip.id = "furigana-tooltip";
    tooltip.setAttribute("role", "tooltip");
    document.body.appendChild(tooltip);

    tooltip.addEventListener("mouseenter", () => clearTimeout(hideTimer));
    tooltip.addEventListener("mouseleave", () => {
      activeRuby = null;
      hide();
    });

    return tooltip;
  }

  function renderPitchSVG(reading, accent) {
    const morae = [];
    for (let i = 0; i < reading.length; i++) {
      const ch = reading[i];
      if (SMALL_KANA.includes(ch) && morae.length > 0) {
        morae[morae.length - 1] += ch;
      } else {
        morae.push(ch);
      }
    }

    const n = morae.length;
    if (n === 0) return "";

    const pattern = [];
    if (accent === 0) {
      pattern.push("L");
      for (let i = 1; i < n; i++) pattern.push("H");
    } else if (accent === 1) {
      pattern.push("H");
      for (let i = 1; i < n; i++) pattern.push("L");
    } else {
      pattern.push("L");
      for (let i = 1; i < n; i++) {
        pattern.push(i < accent ? "H" : "L");
      }
    }

    const moraWidth = 30;
    const paddingX = 12;
    const width = paddingX * 2 + moraWidth * n + (accent === 0 ? moraWidth : 0);
    const height = 56;
    const yHigh = 14;
    const yLow = 36;

    let pathD = "";
    const circles = [];
    const labels = [];

    for (let i = 0; i < n; i++) {
      const x = paddingX + i * moraWidth + moraWidth / 2;
      const y = pattern[i] === "H" ? yHigh : yLow;

      pathD += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
      circles.push(
        `<circle cx="${x}" cy="${y}" r="5" fill="${pattern[i] === "H" ? "#d4ff00" : "#ffffff"}" stroke="#000000" stroke-width="2.5" />`
      );
      labels.push(
        `<text x="${x}" y="52" text-anchor="middle" font-size="11" font-weight="300" fill="#000000" font-family="'Noto Sans JP','Yu Gothic',sans-serif">${escapeHtml(morae[i])}</text>`
      );
    }

    if (accent === 0) {
      const x = paddingX + n * moraWidth + moraWidth / 2;
      pathD += ` L ${x} ${yHigh}`;
      circles.push(
        `<circle cx="${x}" cy="${yHigh}" r="5" fill="none" stroke="#000000" stroke-width="2.5" stroke-dasharray="4 3" />`
      );
    }

    return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="${pathD}" fill="none" stroke="#000000" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter" />
      ${circles.join("")}
      ${labels.join("")}
    </svg>`;
  }

  function getAccentLabel(reading, accent) {
    if (!reading || accent < 0) return "";
    const moraCount = Array.from(reading).reduce((count, ch) => count + (SMALL_KANA.includes(ch) ? 0 : 1), 0);
    if (accent === 0) return "[0] HEIBAN";
    if (accent === 1) return "[1] ATAMADAKA";
    if (accent === moraCount) return `[${accent}] ODAKA`;
    return `[${accent}] NAKADAKA`;
  }

  function schedulePosition(rubyEl) {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      positionTooltip(rubyEl);
    });
  }

  function positionTooltip(rubyEl) {
    if (!tooltip || !rubyEl || !document.body.contains(rubyEl)) return;

    const rect = rubyEl.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    if (tipRect.width === 0 || tipRect.height === 0) return;

    const belowGap = 14;
    const aboveGap = 48;
    const centerLeft = rect.left + (rect.width - tipRect.width) / 2;
    let left = centerLeft;
    let top = rect.bottom + belowGap;

    if (left + tipRect.width > window.innerWidth - 10) {
      left = window.innerWidth - tipRect.width - 10;
    }
    if (left < 10) left = 10;

    if (top + tipRect.height > window.innerHeight - 10) {
      top = rect.top - tipRect.height - aboveGap;
    }
    if (top < 10) {
      top = 10;
    }

    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  }

  function buildGlossRows(translation) {
    const glosses = translation.split("; ");
    return glosses.map((gloss, index) => {
      const number = index + 1;
      return `<div class="ft-gloss-row">
        <span class="ft-tag ft-gloss-num">${number}</span>
        <span class="ft-gloss">${escapeHtml(gloss)}</span>
      </div>`;
    }).join("");
  }

  function show(rubyEl) {
    const text = rubyEl.childNodes[0]?.textContent || rubyEl.textContent;
    const rt = rubyEl.querySelector("rt");
    const reading = rt ? rt.textContent : "";

    const hoverData = window.HOVER_DATA || {};
    const data = hoverData[text] || {};

    const translation = data.t || "";
    const pitch = data.p !== undefined ? data.p : -1;
    if (!translation && pitch < 0) return;

    const tip = ensureTooltip();
    clearTimeout(hideTimer);
    activeRuby = rubyEl;

    let html = '<div class="ft-inner">';
    html += '<div class="ft-header">';
    html += `<span class="ft-word">${escapeHtml(text)}</span>`;
    if (reading) {
      html += `<span class="ft-reading">${escapeHtml(reading)}</span>`;
    }
    html += "</div>";

    if (pitch >= 0 && reading) {
      html += '<div class="ft-section">';
      html += '<div class="ft-pitch-wrap">';
      html += `<span class="ft-tag">${escapeHtml(getAccentLabel(reading, pitch))}</span>`;
      html += `<div class="ft-pitch">${renderPitchSVG(reading, pitch)}</div>`;
      html += "</div></div>";
    }

    if (translation) {
      html += '<div class="ft-section">';
      html += '<div class="ft-pitch-wrap">';
      html += '<span class="ft-tag">MEANING</span>';
      html += `<div class="ft-glosses">${buildGlossRows(translation)}</div>`;
      html += "</div></div>";
    }

    html += "</div>";
    tip.innerHTML = html;
    tip.classList.add("ft-visible");
    schedulePosition(rubyEl);
  }

  function hide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (tooltip && !tooltip.matches(":hover")) {
        tooltip.classList.remove("ft-visible");
      }
    }, 160);
  }

  function getRubyFromEventTarget(target) {
    return target instanceof Element ? target.closest("ruby.furigana-ruby") : null;
  }

  function shouldKeepVisible(nextTarget, currentRuby) {
    if (!nextTarget || !(nextTarget instanceof Element)) return false;
    if (tooltip?.contains(nextTarget)) return true;
    if (currentRuby?.contains(nextTarget)) return true;
    return false;
  }

  let hoverEnabled = true;

  chrome.storage.local.get(["hoverEnabled"], (result) => {
    hoverEnabled = result.hoverEnabled !== false;
  });

  document.addEventListener("furigana-hover-toggle", (event) => {
    hoverEnabled = event.detail.enabled;
    if (!hoverEnabled) {
      activeRuby = null;
      hide();
    }
  });

  document.addEventListener("pointerenter", (event) => {
    if (!hoverEnabled) return;

    const ruby = getRubyFromEventTarget(event.target);
    if (!ruby) return;
    if (ruby === activeRuby && tooltip?.classList.contains("ft-visible")) return;

    show(ruby);
  }, true);

  document.addEventListener("pointerleave", (event) => {
    const ruby = getRubyFromEventTarget(event.target);
    if (!ruby) return;
    if (shouldKeepVisible(event.relatedTarget, ruby)) return;

    activeRuby = null;
    hide();
  }, true);

  window.addEventListener("scroll", () => {
    if (activeRuby && tooltip?.classList.contains("ft-visible")) {
      schedulePosition(activeRuby);
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (activeRuby && tooltip?.classList.contains("ft-visible")) {
      schedulePosition(activeRuby);
    }
  });
})();
