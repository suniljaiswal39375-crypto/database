/* JARVIS — demo mode shim.
 * When this page is opened as a plain website (no extension around it),
 * the chrome.* APIs don't exist — so we simulate browser commands here.
 * Inside the real extension this file does nothing.
 */
'use strict';

window.JarvisDemo = (() => {
  const active = !(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function platformLabel(platform) {
    return platform === 'spotify' ? 'Spotify' : platform === 'ytmusic' ? 'YouTube Music' : 'YouTube';
  }

  function searchUrl(platform, query) {
    const q = encodeURIComponent(query);
    if (platform === 'spotify') return `https://open.spotify.com/search/${q}`;
    if (platform === 'ytmusic') return `https://music.youtube.com/search?q=${q}`;
    return `https://www.youtube.com/results?search_query=${q}`;
  }

  function tryOpen(url) {
    try { window.open(url, '_blank', 'noopener'); } catch (_) { /* popup blockers are fine */ }
  }

  async function execute(intent) {
    await sleep(250); // tiny delay so the "thinking" state is visible
    switch (intent.action) {
      case 'open': {
        const target = window.JarvisNLU.resolveTarget(intent.target);
        tryOpen(target.url);
        return { ok: true, reply: `[demo] Opening ${target.label}, sir — with the extension installed this opens as a real browser tab.` };
      }
      case 'open_incognito':
        return { ok: true, reply: '[demo] Incognito requires the extension, sir. Once installed, this opens a private window — optionally directly on a site.' };
      case 'play': {
        tryOpen(searchUrl(intent.platform, intent.query));
        const label = platformLabel(intent.platform);
        return { ok: true, reply: `[demo] Searching "${intent.query}" on ${label}, sir — with the extension installed, the first result starts playing automatically.` };
      }
      case 'play_pause':
        return { ok: true, reply: intent.mode === 'resume' ? '[demo] Resuming playback, sir.' : '[demo] Playback paused, sir.' };
      case 'media_next':
        return { ok: true, reply: '[demo] Skipping to the next track, sir.' };
      case 'media_prev':
        return { ok: true, reply: '[demo] Previous track, sir.' };
      case 'close_tab':
        return { ok: true, reply: '[demo] Tab closed, sir.' };
      case 'close_all_tabs':
        return { ok: true, reply: '[demo] All other tabs closed, sir. I kept myself open.' };
      case 'close_window':
        return { ok: true, reply: '[demo] Window closed, sir.' };
      case 'tab_next':
        return { ok: true, reply: '[demo] Switched to the next tab, sir.' };
      case 'tab_prev':
        return { ok: true, reply: '[demo] Switched to the previous tab, sir.' };
      case 'navigate':
        return { ok: true, reply: `[demo] ${intent.mode === 'reload' ? 'Reloading' : intent.mode === 'back' ? 'Going back' : 'Going forward'}, sir.` };
      case 'scroll':
        return { ok: true, reply: `[demo] Scrolling ${intent.dir}, sir.` };
      case 'mute':
        return { ok: true, reply: `[demo] Tab ${intent.on ? 'muted' : 'unmuted'}, sir.` };
      case 'fullscreen':
        return { ok: true, reply: '[demo] Toggling fullscreen, sir.' };
      case 'bookmark':
        return { ok: true, reply: '[demo] Page bookmarked, sir.' };
      case 'screenshot':
        return { ok: true, reply: '[demo] Screenshot captured and saved to your downloads, sir.' };
      case 'read_page':
        return { ok: true, reply: '[demo] Reading the current page aloud, sir.' };
      case 'search':
        tryOpen('https://www.google.com/search?q=' + encodeURIComponent(intent.query));
        return { ok: true, reply: `[demo] Searching Google for "${intent.query}", sir.` };
      default:
        return { ok: true, reply: `[demo] Command "${intent.action}" acknowledged, sir.` };
    }
  }

  return { active, execute };
})();
