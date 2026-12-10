/* Quick unit tests for the JARVIS intent parser. Run: node jarvis/tests/nlu.test.js */
'use strict';

const NLU = require('../extension/nlu.js');

let pass = 0, fail = 0;

function check(text, expected) {
  const got = NLU.parseCommand(text);
  const ok = expected === null
    ? got === null
    : got && got.action === expected.action &&
      Object.entries(expected).every(([k, v]) => k === 'action' || JSON.stringify(got[k]) === JSON.stringify(v));
  if (ok) { pass++; }
  else {
    fail++;
    console.error(`FAIL: "${text}"\n  expected: ${JSON.stringify(expected)}\n  got:      ${JSON.stringify(got)}`);
  }
}

/* small talk & meta */
check('help', { action: 'help' });
check('Hey Jarvis, who are you?', { action: 'who_are_you' });
check('hello', { action: 'greet' });
check('thank you', { action: 'thanks' });

/* incognito */
check('open incognito', { action: 'open_incognito', target: null });
check('open incognito mode and open youtube', { action: 'open_incognito', target: 'youtube' });
check('launch private window and visit github', { action: 'open_incognito', target: 'github' });

/* playback */
check('play despacito on youtube', { action: 'play', query: 'despacito', platform: 'youtube' });
check('play lofi beats on spotify', { action: 'play', query: 'lofi beats', platform: 'spotify' });
check('play afsos on youtube music', { action: 'play', query: 'afsos', platform: 'ytmusic' });
check('jarvis, play the drums on youtube', { action: 'play', query: 'the drums', platform: 'youtube' });
check('play interstellar soundtrack', { action: 'play', query: 'interstellar soundtrack', platform: 'youtube' });
check('pause', { action: 'play_pause', mode: 'pause' });
check('stop the music', { action: 'play_pause', mode: 'pause' });
check('resume', { action: 'play_pause', mode: 'resume' });
check('next song', { action: 'media_next' });
check('previous track', { action: 'media_prev' });

/* tabs & windows */
check('close tab', { action: 'close_tab' });
check('close all tabs', { action: 'close_all_tabs' });
check('close window', { action: 'close_window' });
check('next tab', { action: 'tab_next' });
check('previous tab', { action: 'tab_prev' });

/* navigation */
check('go back', { action: 'navigate', mode: 'back' });
check('reload', { action: 'navigate', mode: 'reload' });
check('scroll down', { action: 'scroll', dir: 'down' });
check('mute', { action: 'mute', on: true });
check('fullscreen', { action: 'fullscreen' });
check('bookmark this page', { action: 'bookmark' });
check('take a screenshot', { action: 'screenshot' });
check('read this page', { action: 'read_page' });

/* knowledge */
check('what time is it', { action: 'time' });
check("what's the date", { action: 'date' });
check('tell me about iron man', { action: 'wiki', query: 'iron man' });
check('who is tony stark', { action: 'wiki', query: 'tony stark' });
check('what is photosynthesis', { action: 'wiki', query: 'photosynthesis' });

/* search & open */
check('search for best restaurants near me', { action: 'search', query: 'best restaurants near me' });
check('google weather in panipat', { action: 'search', query: 'weather in panipat' });
check('open youtube', { action: 'open', target: 'youtube' });
check('please open flipkart', { action: 'open', target: 'flipkart' }); // "please" stripped? no — leading filler handled
check('go to github.com', { action: 'open', target: 'github.com' });
check('hey jarvis, open gmail', { action: 'open', target: 'gmail' });

/* fallback */
check('sing me a song', null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
