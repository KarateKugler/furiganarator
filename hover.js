/**
 * Furigana Hover Tooltip
 * Shows detailed info (reading, translation, pitch accent) on hover over annotated kanji.
 */

(() => {
  "use strict";

  let tooltip = null;
  let hideTimer = null;

  function ensureTooltip() {
    if (tooltip) return tooltip;
    tooltip = document.createElement("div");
    tooltip.id = "furigana-tooltip";
    tooltip.setAttribute("role", "tooltip");
    document.body.appendChild(tooltip);
    
    // Keep tooltip visible when hovering over it
    tooltip.addEventListener("mouseenter", () => clearTimeout(hideTimer));
    tooltip.addEventListener("mouseleave", () => hide());
    
    return tooltip;
  }

  /**
   * Generate pitch accent SVG visualization.
   * accent = 0: heiban (flat) — low then high, stays high
   * accent = 1: atamadaka — high then drops
   * accent = n: nakadaka — rises, drops after mora n
   * accent = last: odaka — rises, drops at end
   */
  function renderPitchSVG(reading, accent) {
    // Count morae (combine small kana with previous)
    const morae = [];
    for (let i = 0; i < reading.length; i++) {
      const ch = reading[i];
      // Small kana (ゃゅょぁぃぅぇぉっ) attach to previous mora
      if ("ゃゅょャュョァィゥェォっッ".includes(ch) && morae.length > 0) {
        morae[morae.length - 1] += ch;
      } else {
        morae.push(ch);
      }
    }

    const n = morae.length;
    if (n === 0) return "";

    // Determine high/low pattern
    // Each mora is either H(igh) or L(ow)
    const pattern = [];
    if (accent === 0) {
      // Heiban: LHHH...H
      pattern.push("L");
      for (let i = 1; i < n; i++) pattern.push("H");
    } else if (accent === 1) {
      // Atamadaka: HLLL...L
      pattern.push("H");
      for (let i = 1; i < n; i++) pattern.push("L");
    } else {
      // Nakadaka/Odaka: LHHH...HLL...L (drops after position accent)
      pattern.push("L");
      for (let i = 1; i < n; i++) {
        pattern.push(i < accent ? "H" : "L");
      }
    }

    // Build SVG
    const moraW = 28;
    const w = moraW * n + 20;
    const h = 52;
    const yH = 14; // y position for High
    const yL = 36; // y position for Low
    const padL = 10;

    let pathD = "";
    const circles = [];
    const labels = [];

    for (let i = 0; i < n; i++) {
      const x = padL + i * moraW + moraW / 2;
      const y = pattern[i] === "H" ? yH : yL;

      if (i === 0) {
        pathD += `M ${x} ${y}`;
      } else {
        pathD += ` L ${x} ${y}`;
      }

      circles.push(`<circle cx="${x}" cy="${y}" r="4" fill="${pattern[i] === 'H' ? '#e94560' : '#4a9eff'}" />`);
      labels.push(`<text x="${x}" y="${h - 2}" text-anchor="middle" font-size="11" fill="#ccc" font-family="'Noto Sans JP',sans-serif">${morae[i]}</text>`);
    }

    // Add downstep indicator after the word (particle position)
    if (accent === 0) {
      // Heiban: show a trailing H to indicate no drop
      const x = padL + n * moraW + moraW / 2;
      pathD += ` L ${x} ${yH}`;
      circles.push(`<circle cx="${x}" cy="${yH}" r="3" fill="none" stroke="#e94560" stroke-width="1.5" stroke-dasharray="2,2" />`);
    }

    // Type label
    let typeLabel = "";
    if (accent === 0) typeLabel = "平板";      // heiban
    else if (accent === 1) typeLabel = "頭高";  // atamadaka
    else if (accent === n) typeLabel = "尾高";  // odaka
    else typeLabel = "中高";                     // nakadaka

    return `<svg width="${w + 20}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <path d="${pathD}" fill="none" stroke="#666" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      ${circles.join("")}
      ${labels.join("")}
      <text x="${w + 15}" y="${(yH + yL) / 2 + 4}" text-anchor="end" font-size="9" fill="#888">[${accent}] ${typeLabel}</text>
    </svg>`;
  }

  function show(rubyEl) {
    const text = rubyEl.childNodes[0]?.textContent || rubyEl.textContent;
    const rt = rubyEl.querySelector("rt");
    const reading = rt ? rt.textContent : "";

    const hoverData = window.HOVER_DATA || {};
    const data = hoverData[text] || {};

    const translation = data.t || "";
    const pitch = data.p !== undefined ? data.p : -1;

    // Don't show tooltip if we have nothing extra
    if (!translation && pitch < 0) return;

    const tip = ensureTooltip();
    clearTimeout(hideTimer);

    // Build content
    let html = '<div class="ft-inner">';

    // Word + reading header
    html += `<div class="ft-header">`;
    html += `<span class="ft-word">${text}</span>`;
    if (reading) {
      html += `<span class="ft-reading">【${reading}】</span>`;
    }
    html += `</div>`;

    // Pitch accent
    if (pitch >= 0 && reading) {
      html += `<div class="ft-pitch">${renderPitchSVG(reading, pitch)}</div>`;
    }

    // Translation
    if (translation) {
      // Split multiple glosses
      const glosses = translation.split("; ");
      html += `<div class="ft-trans">`;
      glosses.forEach((g, i) => {
        html += `<span class="ft-gloss">${i + 1}. ${g}</span>`;
      });
      html += `</div>`;
    }

    html += "</div>";
    tip.innerHTML = html;
    tip.classList.add("ft-visible");

    // Position near the element
    const rect = rubyEl.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();

    let left = rect.left + window.scrollX;
    let top = rect.bottom + window.scrollY + 6;

    // Keep within viewport
    if (left + tipRect.width > window.innerWidth - 10) {
      left = window.innerWidth - tipRect.width - 10 + window.scrollX;
    }
    if (left < 10) left = 10;

    // If tooltip goes below viewport, show above
    if (rect.bottom + tipRect.height + 10 > window.innerHeight) {
      top = rect.top + window.scrollY - tipRect.height - 6;
    }

    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }

  function hide() {
    hideTimer = setTimeout(() => {
      if (tooltip) tooltip.classList.remove("ft-visible");
    }, 150);
  }

  // Event delegation on body
  let hoverEnabled = true;

  chrome.storage.local.get(["hoverEnabled"], (result) => {
    hoverEnabled = result.hoverEnabled !== false;
  });

  document.addEventListener("furigana-hover-toggle", (e) => {
    hoverEnabled = e.detail.enabled;
    if (!hoverEnabled) hide();
  });

  document.addEventListener("mouseover", (e) => {
    if (!hoverEnabled) return;
    const ruby = e.target.closest("ruby.furigana-ruby");
    if (ruby) show(ruby);
  });

  document.addEventListener("mouseout", (e) => {
    const ruby = e.target.closest("ruby.furigana-ruby");
    if (ruby) hide();
  });
})();
