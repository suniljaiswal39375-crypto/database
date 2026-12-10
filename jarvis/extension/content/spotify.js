/* JARVIS — Spotify Web Player controller (content script). */
'use strict';

(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const FIRST_RESULT_SELECTORS = [
    '[data-testid="search-result-card"] a[href*="/track/"]',
    'a[data-testid="internal-track-link"]',
    'div[role="row"] a[href*="/track/"]',
    'a[href*="/track/"]'
  ];

  async function clickFirstResult() {
    for (let i = 0; i < 24; i++) {
      for (const sel of FIRST_RESULT_SELECTORS) {
        const el = document.querySelector(sel);
        if (el) {
          el.click();
          await sleep(600);
          pressPlay();
          return true;
        }
      }
      await sleep(500);
    }
    return false;
  }

  function pressPlay() {
    const btn = document.querySelector('[data-testid="control-button-playpause"]');
    // Only press if it currently shows "play" (i.e. playback hasn't started).
    const label = (btn && (btn.getAttribute('aria-label') || '')).toLowerCase();
    if (btn && label.includes('play')) btn.click();
  }

  function media(command) {
    const find = (testid) => document.querySelector(`[data-testid="${testid}"]`);
    switch (command) {
      case 'pause': {
        const btn = find('control-button-playpause');
        const label = (btn && (btn.getAttribute('aria-label') || '')).toLowerCase();
        if (btn && label.includes('pause')) { btn.click(); return true; }
        return !!btn;
      }
      case 'resume': {
        const btn = find('control-button-playpause');
        const label = (btn && (btn.getAttribute('aria-label') || '')).toLowerCase();
        if (btn && label.includes('play')) { btn.click(); return true; }
        return !!btn;
      }
      case 'next': {
        const btn = find('control-button-skip-forward');
        if (btn) { btn.click(); return true; }
        return false;
      }
      case 'prev': {
        const btn = find('control-button-skip-back');
        if (btn) { btn.click(); return true; }
        return false;
      }
      default:
        return false;
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg) return;
    if (msg.type === 'jarvis.clickFirst') {
      clickFirstResult().then((ok) => sendResponse({ ok }));
      return true;
    }
    if (msg.type === 'jarvis.media') {
      sendResponse({ ok: media(msg.command) });
      return false;
    }
    return false;
  });
})();
