export function createGameSession(key, restore, serialize, readState) {
  let state;
  try {
    state = restore(JSON.parse(localStorage.getItem(key)));
  } catch {
    state = restore();
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(serialize(readState())));
      return true;
    } catch {
      return false;
    }
  }

  return { state, save };
}

export function bindStudyReturn(link, onExit) {
  const destination = new URL('../../index.html?resume=1', import.meta.url);
  link.href = destination.href;
  link.addEventListener('click', onExit);
}

export function createVoice() {
  const synth = window.speechSynthesis;
  const available = Boolean(synth && window.SpeechSynthesisUtterance);
  let enabled = false;
  function stop() {
    if (enabled) synth.cancel();
  }

  return {
    available,
    stop,
    enable(value) {
      stop();
      enabled = available && Boolean(value);
    },
    speak(text, delivery) {
      if (!enabled) return;
      if (!delivery?.continueLine) stop();
      const line = new SpeechSynthesisUtterance(text);
      line.lang = delivery?.voice?.lang || 'de-CH';
      line.rate = delivery?.rate ?? 0.94;
      if (delivery?.voice) line.voice = delivery.voice;
      if (delivery?.pitch) line.pitch = delivery.pitch;
      synth.speak(line);
    }
  };
}
