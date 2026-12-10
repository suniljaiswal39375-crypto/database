/* JARVIS — YouTube / YouTube Music controller (content script). */
'use strict';

(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const FIRST_RESULT_SELECTORS = [
    'ytd-video-renderer a#video-title[href*="watch"]',
    'a#video-title[href*="watch"]',
    'ytd-rich-item-renderer a[href*="/watch"]',
    'ytmusic-video-renderer a[href*="watch"]',
    'ytmusic-shelf-renderer a[href*="watch"]',
    'a[href^="/watch"]'
  ];

  async function clickFirstResult() {
    for (let i = 0; i < 24; i++) {
      for (const sel of FIRST_RESULT_SELECTORS) {
        const el = document.querySelector(sel);
        if (el) {
          el.click();
          waitForVideoThenPlay();
          return true;
        }
      }
      await sleep(500);
    }
    return false;
  }

  function showUnmuteToast(video) {
    if (document.getElementById('jarvis-unmute-toast')) return;
    const toast = document.createElement('div');
    toast.id = 'jarvis-unmute-toast';
    toast.textContent = '🔇 JARVIS: autoplay was muted — click anywhere to unmute';
    Object.assign(toast.style, {
      position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(8,20,38,0.92)', color: '#7dd3fc', padding: '10px 18px',
      borderRadius: '999px', zIndex: '2147483647', font: '600 13px system-ui',
      boxShadow: '0 4px 24px rgba(0,0,0,0.45)', cursor: 'pointer'
    });
    document.body.appendChild(toast);
    const unmute = () => {
      video.muted = false;
      video.play().catch(() => {});
      toast.remove();
      window.removeEventListener('click', unmute, true);
    };
    window.addEventListener('click', unmute, true);
    toast.addEventListener('click', unmute);
    setTimeout(() => toast.remove(), 15000);
  }

  async function tryPlay() {
    const v = document.querySelector('video');
    if (!v) return;
    try {
      await v.play();
      if (v.muted) showUnmuteToast(v);
    } catch (e) {
      v.muted = true;
      try { await v.play(); } catch (_) { /* ignore */ }
      showUnmuteToast(v);
    }
  }

  function waitForVideoThenPlay() {
    let tries = 0;
    const timer = setInterval(() => {
      const v = document.querySelector('video');
      if (v) {
        clearInterval(timer);
        tryPlay();
      } else if (++tries > 30) {
        clearInterval(timer);
      }
    }, 500);
  }

  function media(command) {
    const v = document.querySelector('video');
    switch (command) {
      case 'pause':
        if (v) { v.pause(); return true; }
        return false;
      case 'resume':
        if (v) { tryPlay(); return true; }
        return false;
      case 'next': {
        const btn = document.querySelector('.ytp-next-button, .ytmusic-player-bar [title="Next"]');
        if (btn) { btn.click(); return true; }
        return false;
      }
      case 'prev': {
        const btn = document.querySelector('.ytp-prev-button, .ytmusic-player-bar [title="Previous"]');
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

  // If we landed directly on a watch page (e.g. fresh navigation), make sure playback starts.
  if (location.pathname.startsWith('/watch')) waitForVideoThenPlay();
})();
