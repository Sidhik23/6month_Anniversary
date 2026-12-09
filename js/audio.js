/* ==========================================================================
   js/audio.js — Continuous "Alfaaz" Background Audio + Synced English Lyrics
   Persists playback position, play/pause state & lyrics drawer across pages.
   ========================================================================== */

(function () {
  const STORAGE_KEYS = {
    time: 'alfaaz_current_time',
    playing: 'alfaaz_is_playing',
    interacted: 'alfaaz_user_interacted',
    lyricsOpen: 'alfaaz_lyrics_open',
  };

  const TRACK_SRC = 'assets/alfaaz.mp3';

  // English lyric lines synced smoothly across the track progression
  const ENGLISH_LYRICS = [
    { at: 0.0, text: 'Without even realizing it, my heart changed...' },
    { at: 0.08, text: 'What can I do now? I have fallen completely in love.' },
    { at: 0.16, text: 'Before catching a glimpse of you, I feared giving my heart away.' },
    { at: 0.24, text: 'Tell them about me too, so they never forget me.' },
    { at: 0.32, text: 'What can I say in their praise? Words simply fall short.' },
    { at: 0.41, text: 'Whatever is mine, every bit of it belongs to you.' },
    { at: 0.5, text: 'I swear, there is no one more special to me than you.' },
    { at: 0.59, text: 'May you sit before my eyes for a long, unhurried time.' },
    { at: 0.67, text: 'May I gaze at you all night until the break of dawn.' },
    { at: 0.75, text: 'I would gather roses from the garden just for you, my love.' },
    { at: 0.83, text: 'You shine brighter than the stars; none could ever compare.' },
    { at: 0.91, text: 'There are only two words left: either it is you, or no one.' },
  ];

  const audio = new Audio();
  audio.src = TRACK_SRC;
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0.72;

  let isReady = false;
  let hasError = false;
  let activeLyricIdx = 0;

  let pillEl = null;
  let toggleBtn = null;
  let statusEl = null;
  let lyricsBtn = null;
  let lyricsCard = null;
  let lyricsCloseBtn = null;
  let lyricLinesEls = [];

  function getSavedPlaying() {
    const raw = sessionStorage.getItem(STORAGE_KEYS.playing);
    if (raw === null) return true;
    return raw === 'true';
  }

  function setSavedPlaying(value) {
    sessionStorage.setItem(STORAGE_KEYS.playing, String(Boolean(value)));
  }

  function saveState() {
    if (!hasError && Number.isFinite(audio.currentTime)) {
      sessionStorage.setItem(STORAGE_KEYS.time, String(audio.currentTime));
    }
  }

  function restoreTime() {
    const saved = parseFloat(sessionStorage.getItem(STORAGE_KEYS.time) || '0');
    if (Number.isFinite(saved) && saved > 0) {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = saved % audio.duration;
      } else {
        audio.currentTime = saved;
      }
    }
  }

  function computeLyricIndex() {
    const duration =
      Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 210;
    const progress = ((audio.currentTime || 0) % duration) / duration;

    let idx = 0;
    for (let i = 0; i < ENGLISH_LYRICS.length; i += 1) {
      if (progress >= ENGLISH_LYRICS[i].at) {
        idx = i;
      }
    }
    return idx;
  }

  function syncLyricsHighlight() {
    const nextIdx = computeLyricIndex();
    if (nextIdx !== activeLyricIdx || !lyricLinesEls[activeLyricIdx]?.classList.contains('is-active')) {
      activeLyricIdx = nextIdx;
      lyricLinesEls.forEach((el, idx) => {
        const isActive = idx === activeLyricIdx;
        el.classList.toggle('is-active', isActive);
        if (isActive && lyricsCard && lyricsCard.classList.contains('is-open')) {
          el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    }
  }

  function updateUI(stateText) {
    if (!pillEl || !toggleBtn || !statusEl) return;

    const playing = !audio.paused && !audio.ended && !hasError;
    pillEl.classList.toggle('is-playing', playing);
    toggleBtn.setAttribute('aria-pressed', String(playing));
    toggleBtn.setAttribute(
      'aria-label',
      playing ? 'Pause Alfaaz background music' : 'Play Alfaaz background music'
    );

    toggleBtn.innerHTML = playing
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"></path></svg>';

    syncLyricsHighlight();

    if (stateText) {
      statusEl.textContent = stateText;
    } else if (hasError) {
      statusEl.textContent = 'Add assets/alfaaz.mp3';
    } else if (playing) {
      statusEl.textContent = ENGLISH_LYRICS[activeLyricIdx].text;
    } else {
      statusEl.textContent = 'Tap to play Alfaaz';
    }
  }

  function setLyricsOpen(open) {
    if (!lyricsCard || !lyricsBtn) return;
    lyricsCard.classList.toggle('is-open', open);
    lyricsCard.setAttribute('aria-hidden', String(!open));
    lyricsBtn.setAttribute('aria-expanded', String(open));
    sessionStorage.setItem(STORAGE_KEYS.lyricsOpen, String(open));
    if (open && lyricLinesEls[activeLyricIdx]) {
      lyricLinesEls[activeLyricIdx].scrollIntoView({ block: 'nearest' });
    }
  }

  async function tryPlay() {
    if (hasError) return false;
    try {
      if (!isReady && audio.readyState >= 1) {
        restoreTime();
        isReady = true;
      }
      await audio.play();
      setSavedPlaying(true);
      updateUI();
      return true;
    } catch (_err) {
      updateUI('Tap anywhere to play');
      return false;
    }
  }

  function pauseAudio() {
    audio.pause();
    setSavedPlaying(false);
    saveState();
    updateUI('Paused');
  }

  function toggleAudio() {
    sessionStorage.setItem(STORAGE_KEYS.interacted, 'true');
    if (hasError) {
      updateUI('Add assets/alfaaz.mp3');
      return;
    }
    if (audio.paused) {
      tryPlay();
    } else {
      pauseAudio();
    }
  }

  function createMusicDock() {
    if (document.querySelector('.music-dock')) return;

    const dock = document.createElement('aside');
    dock.className = 'music-dock';
    dock.setAttribute('aria-label', 'Background music and English lyrics');

    const lyricsHtml = ENGLISH_LYRICS.map(
      (line, idx) => `<p class="lyric-line${idx === 0 ? ' is-active' : ''}">${line.text}</p>`
    ).join('');

    dock.innerHTML = `
      <div class="lyrics-card" aria-hidden="true">
        <div class="lyrics-card-head">
          <span>Alfaaz &bull; English Lyrics</span>
          <button type="button" class="lyrics-card-close" aria-label="Hide English lyrics">&times;</button>
        </div>
        <div class="lyrics-scroll">${lyricsHtml}</div>
      </div>

      <div class="music-pill">
        <button type="button" class="music-toggle-btn" aria-label="Play Alfaaz background music" aria-pressed="false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5.14v14l11-7-11-7z"></path>
          </svg>
        </button>
        <div class="music-meta">
          <span class="music-title">Alfaaz</span>
          <span class="music-status">Tap to play Alfaaz</span>
        </div>
        <div class="eq-bars" aria-hidden="true">
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
        </div>
        <button type="button" class="lyrics-toggle-btn" aria-expanded="false" aria-label="Toggle English lyrics">
          Lyrics
        </button>
      </div>
    `;

    document.body.appendChild(dock);

    pillEl = dock.querySelector('.music-pill');
    toggleBtn = dock.querySelector('.music-toggle-btn');
    statusEl = dock.querySelector('.music-status');
    lyricsBtn = dock.querySelector('.lyrics-toggle-btn');
    lyricsCard = dock.querySelector('.lyrics-card');
    lyricsCloseBtn = dock.querySelector('.lyrics-card-close');
    lyricLinesEls = Array.from(dock.querySelectorAll('.lyric-line'));

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleAudio();
    });

    lyricsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setLyricsOpen(!lyricsCard.classList.contains('is-open'));
    });

    lyricsCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setLyricsOpen(false);
    });

    const savedLyricsOpen = sessionStorage.getItem(STORAGE_KEYS.lyricsOpen) === 'true';
    setLyricsOpen(savedLyricsOpen);
  }

  function bindFirstInteractionResume() {
    const unlock = () => {
      sessionStorage.setItem(STORAGE_KEYS.interacted, 'true');
      if (getSavedPlaying() && audio.paused && !hasError) {
        tryPlay();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  audio.addEventListener('loadedmetadata', () => {
    restoreTime();
    isReady = true;
    if (getSavedPlaying()) {
      tryPlay();
    }
  });

  audio.addEventListener('timeupdate', () => {
    if (!audio.paused) {
      saveState();
      updateUI();
    }
  });

  audio.addEventListener('play', () => updateUI());
  audio.addEventListener('pause', () => {
    if (!hasError) updateUI(getSavedPlaying() ? 'Tap anywhere to play' : 'Paused');
  });

  audio.addEventListener('error', () => {
    hasError = true;
    updateUI('Add assets/alfaaz.mp3');
  });

  window.addEventListener('pagehide', saveState);
  window.addEventListener('beforeunload', saveState);

  document.addEventListener('DOMContentLoaded', () => {
    createMusicDock();
    updateUI();
    bindFirstInteractionResume();

    if (getSavedPlaying()) {
      tryPlay();
    } else {
      updateUI('Paused');
    }
  });

  window.AlfaazAudio = {
    saveState,
    play: tryPlay,
    pause: pauseAudio,
    toggle: toggleAudio,
  };
})();
