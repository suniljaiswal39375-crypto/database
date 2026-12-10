/* JARVIS — interface logic: voice I/O, chat, intent routing. */
'use strict';

(() => {
  const $ = (s) => document.querySelector(s);
  const DEMO = !!(window.JarvisDemo && window.JarvisDemo.active);

  /* ---------- state & settings ---------- */
  const defaults = { voice: '', rate: 0.95, pitch: 0.9, wake: true, always: true };
  let settings = { ...defaults };
  try {
    settings = { ...defaults, ...JSON.parse(localStorage.getItem('jarvis.settings') || '{}') };
  } catch (_) { /* ignore */ }

  function saveSettings() {
    try { localStorage.setItem('jarvis.settings', JSON.stringify(settings)); } catch (_) { /* ignore */ }
  }

  const state = {
    recognition: null,
    wantListening: false,
    busy: false,
    greeted: false
  };

  /* ---------- elements ---------- */
  const els = {
    orb: $('#orb'), status: $('#status'), chat: $('#chat'),
    micBtn: $('#mic-btn'), input: $('#cmd-input'), sendBtn: $('#send-btn'),
    settingsBtn: $('#settings-btn'), settings: $('#settings'), settingsClose: $('#settings-close'),
    voiceSelect: $('#voice-select'), rate: $('#rate'), pitch: $('#pitch'),
    rateVal: $('#rate-val'), pitchVal: $('#pitch-val'),
    wakeToggle: $('#wake-toggle'), alwaysToggle: $('#always-toggle'),
    clock: $('#clock'), modePill: $('#mode-pill')
  };

  /* ---------- clock ---------- */
  function tickClock() {
    els.clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  tickClock();
  setInterval(tickClock, 1000);

  if (DEMO) els.modePill.classList.remove('hidden');

  /* ---------- voices / speech synthesis ---------- */
  let voices = [];
  function refreshVoices() {
    voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    if (!voices.length) return;
    els.voiceSelect.innerHTML = '<option value="">System default</option>';
    for (const v of voices) {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      els.voiceSelect.appendChild(opt);
    }
    if (!settings.voice) settings.voice = pickJarvisVoice(voices).name;
    els.voiceSelect.value = settings.voice;
  }

  function pickJarvisVoice(list) {
    const score = (v) => {
      let s = 0;
      if (/en[-_]GB/i.test(v.lang)) s += 5;
      if (/en[-_](US|IN|AU)/i.test(v.lang)) s += 2;
      if (/daniel|google uk english male|male|arthur|oliver|george|ryan|libby/i.test(v.name)) s += 4;
      if (/female|samantha|zira|victoria|karen|serena/i.test(v.name)) s -= 2;
      return s;
    };
    return [...list].sort((a, b) => score(b) - score(a))[0] || null;
  }

  if (window.speechSynthesis) {
    refreshVoices();
    speechSynthesis.onvoiceschanged = refreshVoices;
    setTimeout(refreshVoices, 400);
    setTimeout(refreshVoices, 1500);
  }

  function speak(text) {
    if (!window.speechSynthesis || !text) return;
    try {
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text).replace(/\[demo\]/gi, ''));
      const v = voices.find((x) => x.name === settings.voice);
      if (v) utter.voice = v;
      utter.rate = Number(settings.rate) || 0.95;
      utter.pitch = Number(settings.pitch) || 0.9;
      utter.onstart = () => setOrb('speaking', 'Speaking…');
      utter.onend = () => {
        if (!state.busy) setOrb(state.wantListening ? 'listening' : 'idle',
          state.wantListening ? 'Listening…' : 'Standing by — say "Hey Jarvis" or press the microphone');
      };
      speechSynthesis.speak(utter);
    } catch (_) { /* ignore */ }
  }

  /* ---------- chat & orb ---------- */
  function addMsg(who, content, { html = false } = {}) {
    const div = document.createElement('div');
    div.className = `msg ${who}`;
    const label = document.createElement('span');
    label.className = 'who';
    label.textContent = who === 'user' ? 'You' : 'JARVIS';
    div.appendChild(label);
    if (html) {
      const body = document.createElement('div');
      body.innerHTML = content;
      div.appendChild(body);
    } else {
      div.appendChild(document.createTextNode(content));
    }
    els.chat.appendChild(div);
    els.chat.scrollTop = els.chat.scrollHeight;
    return div;
  }

  function setOrb(stateName, statusText) {
    els.orb.dataset.state = stateName;
    if (statusText != null) els.status.textContent = statusText;
  }

  /* ---------- settings wiring ---------- */
  els.settingsBtn.addEventListener('click', () => els.settings.classList.toggle('hidden'));
  els.settingsClose.addEventListener('click', () => els.settings.classList.add('hidden'));

  els.voiceSelect.addEventListener('change', () => {
    settings.voice = els.voiceSelect.value;
    saveSettings();
    speak('Voice updated, sir.');
  });
  els.rate.addEventListener('input', () => {
    settings.rate = Number(els.rate.value);
    els.rateVal.textContent = settings.rate.toFixed(2);
    saveSettings();
  });
  els.pitch.addEventListener('input', () => {
    settings.pitch = Number(els.pitch.value);
    els.pitchVal.textContent = settings.pitch.toFixed(2);
    saveSettings();
  });
  els.wakeToggle.addEventListener('change', () => { settings.wake = els.wakeToggle.checked; saveSettings(); });
  els.alwaysToggle.addEventListener('change', () => { settings.always = els.alwaysToggle.checked; saveSettings(); });

  els.rate.value = settings.rate;
  els.pitch.value = settings.pitch;
  els.rateVal.textContent = Number(settings.rate).toFixed(2);
  els.pitchVal.textContent = Number(settings.pitch).toFixed(2);
  els.wakeToggle.checked = settings.wake;
  els.alwaysToggle.checked = settings.always;

  /* ---------- speech recognition ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function setupRecognition() {
    if (!SR) return null;
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0].transcript.trim();
        if (res.isFinal) {
          if (text) handleFinal(text);
        } else {
          interim += text + ' ';
        }
      }
      if (interim.trim() && !state.busy) {
        setOrb('listening', `Listening… "${interim.trim()}"`);
      }
    };

    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        state.wantListening = false;
        els.micBtn.classList.remove('live');
        setOrb('idle', 'Microphone access denied — type commands instead.');
      }
    };

    rec.onend = () => {
      // Chrome stops recognition after silence; restart while the mic is "on".
      if (state.wantListening) {
        try { rec.start(); } catch (_) { /* already started */ }
      }
    };

    return rec;
  }

  function toggleListening() {
    if (!SR) {
      setOrb('idle', 'Speech recognition is not available in this browser — type commands instead.');
      return;
    }
    if (!state.recognition) state.recognition = setupRecognition();

    state.wantListening = !state.wantListening;
    els.micBtn.classList.toggle('live', state.wantListening);

    if (state.wantListening) {
      try { state.recognition.start(); } catch (_) { /* already started */ }
      setOrb('listening', 'Listening…');
    } else {
      try { state.recognition.stop(); } catch (_) { /* ignore */ }
      setOrb('idle', 'Standing by — say "Hey Jarvis" or press the microphone');
    }
  }

  els.micBtn.addEventListener('click', toggleListening);

  function handleFinal(text) {
    const wakeMatch = text.match(/\b(hey\s+)?jarvis\b/i);
    if (settings.wake && wakeMatch) {
      const stripped = text.replace(wakeMatch[0], '').replace(/^[\s,]+/, '').trim();
      if (!stripped) {
        setOrb('listening', 'Yes, sir?');
        speak('Yes, sir?');
        return;
      }
      runCommand(stripped);
    } else if (settings.always) {
      runCommand(text);
    } else {
      setOrb('listening', `Heard "${text}" — say "Hey Jarvis" before the command.`);
    }
  }

  /* ---------- text input ---------- */
  function submitTyped() {
    const text = els.input.value.trim();
    if (!text) return;
    els.input.value = '';
    runCommand(text);
  }
  els.sendBtn.addEventListener('click', submitTyped);
  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitTyped();
  });

  document.getElementById('chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (chip && chip.dataset.cmd) runCommand(chip.dataset.cmd);
  });

  /* ---------- command execution ---------- */
  function sendIntent(intent) {
    return new Promise((resolve) => {
      if (DEMO || !window.chrome || !chrome.runtime || !chrome.runtime.sendMessage) {
        window.JarvisDemo.execute(intent).then(resolve);
        return;
      }
      try {
        chrome.runtime.sendMessage({ type: 'jarvis.execute', intent }, (res) => {
          if (chrome.runtime.lastError || !res) {
            resolve({ ok: false, reply: 'I lost contact with my extension, sir. Please reload the JARVIS tab.' });
          } else {
            resolve(res);
          }
        });
      } catch (_) {
        resolve({ ok: false, reply: 'I lost contact with my extension, sir. Please reload the JARVIS tab.' });
      }
    });
  }

  async function wiki(query) {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replace(/\s+/g, '_'))}`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('not found');
      const data = await res.json();
      const extract = (data.extract || '').trim();
      if (!extract) throw new Error('empty');
      const spoken = extract.split(/(?<=\.)\s+/).slice(0, 2).join(' ');
      addMsg('jarvis', extract);
      speak(spoken);
      return true;
    } catch (_) {
      speak(`I could not find anything on "${query}", sir.`);
      return false;
    }
  }

  function greeting() {
    const h = new Date().getHours();
    const part = h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
    return `Good ${part}, sir.`;
  }

  async function respondLocal(intent) {
    switch (intent.action) {
      case 'help': {
        const items = window.JarvisNLU.CATALOGUE
          .map(([cmd, desc]) => `<li><code>${cmd}</code> — ${desc}</li>`)
          .join('');
        addMsg('jarvis', `At your service, sir. I can:<ul>${items}</ul>`, { html: true });
        speak('Of course, sir. I can open websites, play music, manage tabs, take screenshots and more. The full list is on screen.');
        return true;
      }
      case 'who_are_you':
        speak('I am JARVIS, sir. Just A Rather Very Intelligent System — your personal browser assistant.');
        return true;
      case 'greet':
        speak(`${greeting()} All systems operational.`);
        return true;
      case 'thanks':
        speak('You are welcome, sir.');
        return true;
      case 'bye':
        speak('Powering down the microphone, sir. Call me when you need me.');
        if (state.wantListening) toggleListening();
        return true;
      case 'time':
        speak(`It is ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, sir.`);
        return true;
      case 'date':
        speak(`Today is ${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, sir.`);
        return true;
      case 'wiki':
        setOrb('thinking', 'Consulting the archives…');
        await wiki(intent.query);
        return true;
      default:
        return false;
    }
  }

  async function runCommand(text) {
    if (state.busy) return;
    state.busy = true;
    addMsg('user', text);
    setOrb('thinking', 'Processing…');

    const intent = window.JarvisNLU.parseCommand(text);

    if (!intent) {
      const reply = `I'm afraid I didn't understand that, sir. Say "help" to see what I can do — or try "search for ${text}".`;
      addMsg('jarvis', reply);
      speak(reply);
      setOrb(state.wantListening ? 'listening' : 'idle',
        state.wantListening ? 'Listening…' : 'Standing by — say "Hey Jarvis" or press the microphone');
      state.busy = false;
      return;
    }

    if (await respondLocal(intent)) {
      setOrb(state.wantListening ? 'listening' : 'idle',
        state.wantListening ? 'Listening…' : 'Standing by — say "Hey Jarvis" or press the microphone');
      state.busy = false;
      return;
    }

    const res = await sendIntent(intent);
    const reply = (res && res.reply) || 'Done, sir.';
    addMsg('jarvis', reply);
    speak(reply);
    setOrb(state.wantListening ? 'listening' : 'idle',
      state.wantListening ? 'Listening…' : 'Standing by — say "Hey Jarvis" or press the microphone');
    state.busy = false;
  }

  /* ---------- boot ---------- */
  function boot() {
    const hello = `${greeting()} JARVIS online. All systems operational. How can I help?`;
    addMsg('jarvis', hello);
    setOrb('idle', 'Standing by — say "Hey Jarvis" or press the microphone');
    if (DEMO) {
      addMsg('jarvis', '[demo] You are viewing the website preview. Voice and chat work here, but real browser control (tabs, incognito, autoplay) needs the Chrome extension installed.');
    }
    speak(hello);
    state.greeted = true;
  }

  boot();
})();
