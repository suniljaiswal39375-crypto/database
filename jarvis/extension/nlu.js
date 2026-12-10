/* JARVIS — natural language understanding (the "brain").
 * Plain browser global + CommonJS export so it can be unit-tested with node.
 * Maps a spoken/typed command to a structured intent: { action, ...params }.
 */
(function (global) {
  'use strict';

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

  function normalize(raw) {
    let t = String(raw || '').toLowerCase().trim();
    t = t.replace(/^(?:hey |ok |okay |yo )?(?:jarvis|hey jarvis|computer|assistant)[,\s]+/i, '');
    t = t.replace(/^(?:please |kindly |can you |could you |would you |will you |i want you to |i'd like you to |i wanna )+/, '');
    t = t.replace(/[.!?]+$/, '').trim();
    return t;
  }

  function resolveTarget(target) {
    const name = String(target || '').trim().toLowerCase().replace(/^(the|a|an)\s+/, '');
    if (!name) return { url: 'https://www.google.com', label: 'Google' };
    if (SITE_MAP[name]) return { url: SITE_MAP[name], label: name };
    if (/^(https?:\/\/)/i.test(name)) return { url: name, label: name };
    if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(name)) return { url: 'https://' + name, label: name };
    if (/^[a-z0-9-]{2,}$/.test(name)) return { url: 'https://www.' + name + '.com', label: name };
    return { url: 'https://www.google.com/search?q=' + encodeURIComponent(name), label: name };
  }

  const PLATFORMS = { 'youtube music': 'ytmusic', 'youtube': 'youtube', 'yt': 'youtube', 'spotify': 'spotify' };

  function parseCommand(raw) {
    const t = normalize(raw);
    if (!t) return null;
    let m;

    /* --- small talk & meta --- */
    if (/^(help|what can you do|what do you do|commands|list commands|show commands|your capabilities|your powers)$/.test(t))
      return { action: 'help' };
    if (/^(who are you|what (?:is|'s) your name|introduce yourself|tell me about yourself)$/.test(t))
      return { action: 'who_are_you' };
    if (/^(hi|hello|hey|good (?:morning|afternoon|evening)|greetings|namaste)$/.test(t))
      return { action: 'greet' };
    if (/^(thanks|thank you|thankyou|thx|appreciate it)$/.test(t))
      return { action: 'thanks' };
    if (/^(bye|goodbye|good night|see you|shut ?down|go to sleep|sleep mode)$/.test(t))
      return { action: 'bye' };

    /* --- incognito --- */
    m = t.match(/^(?:open |launch |start )?(?:incognito(?: mode)?|private (?:mode|window|browsing))(?: (?:and |and then |then )?(?:open |go to |visit |browse |launch )(.+))?$/);
    if (m) return { action: 'open_incognito', target: m[1] || null };

    /* --- explicit platform playback --- */
    m = t.match(/^(?:play|listen to|put on|start) (.+?) (?:on|via|using|from|in) (youtube music|youtube|yt|spotify)$/);
    if (m) return { action: 'play', query: m[1].trim(), platform: PLATFORMS[m[2]] };

    /* --- playback controls (before generic "play X") --- */
    if (/^(pause|hold|stop)( the)?( music| video| song| playback| media)?$/.test(t))
      return { action: 'play_pause', mode: 'pause' };
    if (/^(resume|continue|unpause|play( the)?( music| video| song| playback| media)?)$/.test(t))
      return { action: 'play_pause', mode: 'resume' };

    /* --- media tracks --- */
    if (/^(next|skip)( song| track| video| media)?$/.test(t)) return { action: 'media_next' };
    if (/^(previous|prev|last)( song| track| video| media| track)?$/.test(t)) return { action: 'media_prev' };

    /* --- tabs & windows --- */
    if (/^(next( browser)? tab|switch to (the )?next tab)$/.test(t)) return { action: 'tab_next' };
    if (/^((previous|prev)( browser)? tab|switch to (the )?(previous|prev|last) tab)$/.test(t)) return { action: 'tab_prev' };
    if (/^(close (all|every) tabs?|close everything)$/.test(t)) return { action: 'close_all_tabs' };
    if (/^close (this |current )?tab$/.test(t)) return { action: 'close_tab' };
    if (/^close (this )?window$/.test(t)) return { action: 'close_window' };

    /* --- page navigation --- */
    if (/^(go back|back|navigate back|previous page)$/.test(t)) return { action: 'navigate', mode: 'back' };
    if (/^(go forward|forward|navigate forward|next page)$/.test(t)) return { action: 'navigate', mode: 'forward' };
    if (/^(reload|refresh)( (the )?page)?$/.test(t)) return { action: 'navigate', mode: 'reload' };
    if (/^scroll (up|down)$/.test(t)) return { action: 'scroll', dir: t.includes('up') ? 'up' : 'down' };

    /* --- tab extras --- */
    if (/^(mute|silence)( the)?( tab| audio| sound)?$/.test(t)) return { action: 'mute', on: true };
    if (/^(unmute|un silence)$/.test(t)) return { action: 'mute', on: false };
    if (/^(fullscreen|full screen|go fullscreen|enter fullscreen)$/.test(t)) return { action: 'fullscreen' };
    if (/^bookmark( this)?( page)?$/.test(t)) return { action: 'bookmark' };
    if (/^(take a? ?screenshot|capture (the )?(screen|page)|screenshot)$/.test(t)) return { action: 'screenshot' };
    if (/^(read|read out|read aloud)( this| the)?( page| article| webpage)?$/.test(t)) return { action: 'read_page' };

    /* --- knowledge (before generic "what is X") --- */
    if (/^what(?: is|'s) the (time|date)$/.test(t) || /^what time is it$/.test(t))
      return { action: t.includes('date') ? 'date' : 'time' };
    if (/^what(?: is|'s) (today|today's date|the day)$/.test(t)) return { action: 'date' };

    m = t.match(/^(?:tell me about|explain|describe|define) (.+)$/);
    if (m) return { action: 'wiki', query: m[1].trim() };
    m = t.match(/^(?:who|what|where) (?:is|was|are|were) (.+)$/);
    if (m) return { action: 'wiki', query: m[1].trim() };

    /* --- search --- */
    m = t.match(/^(?:search( for)?|google|look up|find|search up) (.+)$/);
    if (m) return { action: 'search', query: m[2].trim() };

    /* --- open sites --- */
    m = t.match(/^(?:open|launch|go to|visit|navigate to|browse|take me to|start) (.+)$/);
    if (m) return { action: 'open', target: m[1].trim() };

    /* --- generic playback ("play despacito") — default YouTube --- */
    m = t.match(/^(?:play|listen to|put on) (.+)$/);
    if (m) return { action: 'play', query: m[1].trim(), platform: 'youtube' };

    return null; // not understood
  }

  const CATALOGUE = [
    ['open [website]', 'Open any site — "open youtube", "open github", "open flipkart"'],
    ['open incognito [and go to X]', 'Open a private window, optionally with a site'],
    ['play [song] on youtube / youtube music / spotify', 'Search and start playback'],
    ['play [song]', 'Play on YouTube by default'],
    ['pause / resume / next / previous', 'Control whatever is playing'],
    ['close tab / close all tabs / close window', 'Tab & window management'],
    ['next tab / previous tab', 'Switch tabs'],
    ['go back / go forward / reload / scroll up / scroll down', 'Page navigation'],
    ['mute / unmute / fullscreen / bookmark', 'Tab extras'],
    ['screenshot', 'Save a screenshot to your downloads'],
    ['read this page', 'Read the current page aloud'],
    ['tell me about [topic] / who is [X] / what is [X]', 'Wikipedia summary, spoken aloud'],
    ['search for [anything] / google [anything]', 'Google search'],
    ['what time is it / what is the date', 'Time & date'],
    ['help', 'Show this list']
  ];

  const api = { parseCommand, resolveTarget, CATALOGUE, SITE_MAP, normalize };
  global.JarvisNLU = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
