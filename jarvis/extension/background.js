/* JARVIS — background service worker (the "hands").
 * Executes commands routed from the JARVIS interface (ui/jarvis.js).
 */
'use strict';

const UI_PAGE = 'ui/jarvis.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- lifecycle ---------- */

chrome.runtime.onInstalled.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL(UI_PAGE) });
});

chrome.action.onClicked.addListener(async () => {
  const tabs = await chrome.tabs.query({});
  const existing = tabs.find((t) => t.url && t.url.includes(UI_PAGE));
  if (existing) {
    await chrome.tabs.update(existing.id, { active: true });
    if (existing.windowId != null) await chrome.windows.update(existing.windowId, { focused: true });
  } else {
    chrome.tabs.create({ url: chrome.runtime.getURL(UI_PAGE) });
  }
});

/* ---------- command router ---------- */

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'jarvis.execute' || !msg.intent) return;
  execute(msg.intent)
    .then((reply) => sendResponse({ ok: true, reply }))
    .catch((err) => sendResponse({ ok: false, reply: `I'm afraid that failed, sir: ${err.message}` }));
  return true; // async response
});

async function execute(intent) {
  switch (intent.action) {
    case 'open':            return openTarget(intent.target, false);
    case 'open_incognito':  return openTarget(intent.target, true);
    case 'play':            return playMedia(intent.query, intent.platform);
    case 'play_pause':      return mediaControl(intent.mode === 'resume' ? 'resume' : 'pause');
    case 'media_next':      return mediaControl('next');
    case 'media_prev':      return mediaControl('prev');
    case 'close_tab':       return closeTab();
    case 'close_all_tabs':  return closeAllTabs();
    case 'close_window':    return closeWindow();
    case 'tab_next':        return switchTab(1);
    case 'tab_prev':        return switchTab(-1);
    case 'navigate':        return navigate(intent.mode);
    case 'scroll':          return scroll(intent.dir);
    case 'mute':            return toggleMute();
    case 'fullscreen':      return toggleFullscreen();
    case 'bookmark':        return bookmark();
    case 'screenshot':      return screenshot();
    case 'read_page':       return readPage();
    case 'search':          return openTarget(`search:${intent.query}`, false);
    default:
      return `I don't know how to do "${intent.action}" yet, sir.`;
  }
}

/* ---------- URL resolution ---------- */

const SITE_MAP = {
  google: 'https://www.google.com', youtube: 'https://www.youtube.com',
  'youtube music': 'https://music.youtube.com', yt: 'https://www.youtube.com',
  gmail: 'https://mail.google.com', github: 'https://github.com',
  twitter: 'https://twitter.com', x: 'https://x.com',
  instagram: 'https://www.instagram.com', facebook: 'https://www.facebook.com',
  reddit: 'https://www.reddit.com', netflix: 'https://www.netflix.com',
  spotify: 'https://open.spotify.com', chatgpt: 'https://chat.openai.com',
  'chat gpt': 'https://chat.openai.com', openai: 'https://openai.com',
  wikipedia: 'https://en.wikipedia.org', 'stack overflow': 'https://stackoverflow.com',
  stackoverflow: 'https://stackoverflow.com', linkedin: 'https://www.linkedin.com',
  amazon: 'https://www.amazon.com', flipkart: 'https://www.flipkart.com',
  maps: 'https://maps.google.com', 'google maps': 'https://maps.google.com',
  weather: 'https://www.google.com/search?q=weather', news: 'https://news.google.com',
  whatsapp: 'https://web.whatsapp.com', telegram: 'https://web.telegram.org',
  twitch: 'https://www.twitch.tv', discord: 'https://discord.com/app',
  bing: 'https://www.bing.com', duckduckgo: 'https://duckduckgo.com',
  hotstar: 'https://www.hotstar.com', 'prime video': 'https://www.primevideo.com',
  cricbuzz: 'https://www.cricbuzz.com', espn: 'https://www.espn.com',
  leetcode: 'https://leetcode.com', 'google drive': 'https://drive.google.com',
  'google docs': 'https://docs.google.com', notion: 'https://www.notion.so'
};

function resolveUrl(target) {
  const name = String(target || '').trim().toLowerCase().replace(/^(the|a|an)\s+/, '');
  if (!name) return 'https://www.google.com';
  if (name.startsWith('search:')) {
    return 'https://www.google.com/search?q=' + encodeURIComponent(name.slice(7).trim());
  }
  if (SITE_MAP[name]) return SITE_MAP[name];
  if (/^(https?:\/\/)/i.test(name)) return name;
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(name)) return 'https://' + name;
  if (/^[a-z0-9-]{2,}$/.test(name)) return 'https://www.' + name + '.com';
  return 'https://www.google.com/search?q=' + encodeURIComponent(name);
}

/* ---------- actions ---------- */

async function openTarget(target, incognito) {
  const url = resolveUrl(target);
  const label = String(target || '').replace(/^search:/, 'search for ');
  if (incognito) {
    try {
      await chrome.windows.create({ url, incognito: true });
      return `Incognito window opened${label ? ` with ${label}` : ''}, sir. No history will be recorded.`;
    } catch (e) {
      return 'I could not open incognito, sir. Please enable "Allow in incognito" for JARVIS in chrome://extensions, then try again.';
    }
  }
  await chrome.tabs.create({ url });
  return `Opening ${label || url}, sir.`;
}

function searchUrlFor(platform, query) {
  const q = encodeURIComponent(query);
  if (platform === 'spotify') return `https://open.spotify.com/search/${q}`;
  if (platform === 'ytmusic') return `https://music.youtube.com/search?q=${q}`;
  return `https://www.youtube.com/results?search_query=${q}`;
}

function hostFor(platform) {
  if (platform === 'spotify') return 'open.spotify.com';
  if (platform === 'ytmusic') return 'music.youtube.com';
  return 'youtube.com';
}

async function playMedia(query, platform = 'youtube') {
  const searchUrl = searchUrlFor(platform, query);
  const host = hostFor(platform);
  const tabs = await chrome.tabs.query({});
  let tab = tabs.find((t) => t.url && t.url.includes(host));
  if (tab) {
    await chrome.tabs.update(tab.id, { url: searchUrl, active: true });
  } else {
    tab = await chrome.tabs.create({ url: searchUrl });
  }

  // Ask the content script to click the first result (it polls until the list renders).
  await sleep(1200);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'jarvis.clickFirst' });
      break;
    } catch (e) {
      await sleep(1500); // content script not ready yet
    }
  }

  const label = platform === 'spotify' ? 'Spotify' : platform === 'ytmusic' ? 'YouTube Music' : 'YouTube';
  return `Playing "${query}" on ${label}, sir.`;
}

async function findMediaTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = tabs[0];
  if (active && active.url && /(youtube\.com|open\.spotify\.com)/.test(active.url)) return active;
  const all = await chrome.tabs.query({});
  return all.find((t) => t.url && /(youtube\.com|open\.spotify\.com)/.test(t.url)) || null;
}

async function mediaControl(command) {
  const tab = await findMediaTab();
  if (!tab) return 'Nothing appears to be playing, sir.';
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'jarvis.media', command });
    const lines = { pause: 'Paused.', resume: 'Resuming playback.', next: 'Skipping to the next track.', prev: 'Going back to the previous track.' };
    return lines[command] || 'Done, sir.';
  } catch (e) {
    return 'I could not control that tab, sir. Try reloading the media page.';
  }
}

async function closeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return 'No active tab, sir.';
  if (tab.url && tab.url.includes(UI_PAGE)) {
    return 'That would close me, sir. I rather prefer to stay online.';
  }
  await chrome.tabs.remove(tab.id);
  return 'Tab closed, sir.';
}

async function closeAllTabs() {
  const win = await chrome.windows.getCurrent({ populate: true });
  const keep = win.tabs.filter((t) => t.url && t.url.includes(UI_PAGE));
  const toClose = win.tabs.filter((t) => !(t.url && t.url.includes(UI_PAGE)));
  if (toClose.length === 0) return 'Nothing to close, sir.';
  if (keep.length === 0) await chrome.tabs.create({ windowId: win.id, url: 'about:blank' });
  await chrome.tabs.remove(toClose.map((t) => t.id));
  return `Closed ${toClose.length} tab${toClose.length === 1 ? '' : 's'}, sir. I kept myself open.`;
}

async function closeWindow() {
  const win = await chrome.windows.getCurrent({ populate: true });
  const hasUi = win.tabs.some((t) => t.url && t.url.includes(UI_PAGE));
  if (hasUi) return 'I live in this window, sir. Try "close all tabs" instead.';
  await chrome.windows.remove(win.id);
  return 'Window closed, sir.';
}

async function switchTab(direction) {
  const win = await chrome.windows.getCurrent({ populate: true });
  const tabs = win.tabs;
  if (tabs.length < 2) return 'There is only one tab open, sir.';
  const idx = tabs.findIndex((t) => t.active);
  const next = (idx + direction + tabs.length) % tabs.length;
  await chrome.tabs.update(tabs[next].id, { active: true });
  return `Switched to "${tabs[next].title || 'tab'}", sir.`;
}

async function navigate(mode) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return 'No active tab, sir.';
  try {
    if (mode === 'reload') {
      await chrome.tabs.reload(tab.id);
      return 'Reloading, sir.';
    }
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (m) => { if (m === 'back') history.back(); else history.forward(); },
      args: [mode]
    });
    return mode === 'back' ? 'Going back, sir.' : 'Going forward, sir.';
  } catch (e) {
    return `I cannot navigate this page, sir.`;
  }
}

async function scroll(dir) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return 'No active tab, sir.';
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (d) => window.scrollBy({ top: d === 'up' ? -600 : 600, behavior: 'smooth' }),
    args: [dir]
  });
  return dir === 'up' ? 'Scrolling up, sir.' : 'Scrolling down, sir.';
}

async function toggleMute() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return 'No active tab, sir.';
  const muted = !(tab.mutedInfo && tab.mutedInfo.muted);
  await chrome.tabs.update(tab.id, { muted });
  return muted ? 'Tab muted, sir.' : 'Tab unmuted, sir.';
}

async function toggleFullscreen() {
  const win = await chrome.windows.getCurrent();
  const state = win.state === 'fullscreen' ? 'normal' : 'fullscreen';
  await chrome.windows.update(win.id, { state });
  return state === 'fullscreen' ? 'Entering fullscreen, sir.' : 'Exiting fullscreen, sir.';
}

async function bookmark() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return 'No active tab, sir.';
  await chrome.bookmarks.create({ title: tab.title || 'Bookmark', url: tab.url });
  return `Bookmarked "${tab.title || 'this page'}", sir.`;
}

async function screenshot() {
  const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await chrome.downloads.download({ url: dataUrl, filename: `jarvis-screenshots/screenshot-${stamp}.png` });
  return 'Screenshot captured and saved to your downloads, sir.';
}

async function readPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return 'No active tab, sir.';
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const root = document.querySelector('article') || document.body;
        return (root ? root.innerText : '').replace(/\s+/g, ' ').trim().slice(0, 1200);
      }
    });
    return result || 'This page appears to be empty, sir.';
  } catch (e) {
    return 'I cannot read this page, sir.';
  }
}
