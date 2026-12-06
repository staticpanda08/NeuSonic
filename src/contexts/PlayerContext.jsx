import React, { createContext, useState, useEffect, useRef, useContext } from 'react';
import { useAuth } from './AuthContext';
import { fetchLyrics } from '../services/lyrics';
import { LastfmService } from '../services/lastfm';
import SpotifyService from '../services/spotify';
import YTMusicService from '../services/ytmusic';

const PlayerContext = createContext();

export const PlayerProvider = ({ children }) => {
  const { subsonic } = useAuth();
  
  const audioRef1 = useRef(new Audio());
  const audioRef2 = useRef(new Audio());
  const activeAudioIndex = useRef(0);
  
  const getActiveAudio = () => activeAudioIndex.current === 0 ? audioRef1.current : audioRef2.current;
  const getInactiveAudio = () => activeAudioIndex.current === 0 ? audioRef2.current : audioRef1.current;

  const isInitialLoad = useRef(true);
  const lastTimeSave = useRef(0);
  const handlersRef = useRef({ handleNext: null, handlePrev: null, togglePlayPause: null, playPlayback: null, pausePlayback: null, seek: null });

  // Web Audio API refs
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const gainNodeRef = useRef(null); // for gapless muting
  const preampNodeRef = useRef(null);
  const limiterNodeRef = useRef(null);
  const eqBandNodesRef = useRef({});
  const sourcesInitialized = useRef(false);
  const animationFrameRef = useRef(null);
  const silenceStartPhaseRef = useRef(true);
  const silenceStartBypassRef = useRef(false);
  const silenceEndCounterRef = useRef(0);

  // Infinite Queue refs
  const infiniteQueueFetchedForIdRef = useRef(null);
  const isFetchingInfiniteQueue = useRef(false);

  // Settings sync
  const getSettings = () => {
    return {
      gradualPlayPause: localStorage.getItem('neusonic_gradualPlayPause') !== 'false',
      crossfadeSecs: parseInt(localStorage.getItem('neusonic_crossfadeDuration') || '0', 10),
      skipSilence: localStorage.getItem('neusonic_skipSilence') !== 'false',
      infiniteQueue: localStorage.getItem('neusonic_infiniteQueue') !== 'false',
      lastfmApiKey: localStorage.getItem('neusonic_lastfmApiKey') || '',
      advancedEngine: localStorage.getItem('neusonic_advancedEngine') === 'true',
      replayGain: localStorage.getItem('neusonic_replayGain') !== 'false'
    };
  };

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [lyricsData, setLyricsData] = useState({ plain: '', synced: [] });
  const [isLyricsLoading, setIsLyricsLoading] = useState(false);

  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem('neusonic_volume');
    return saved ? parseFloat(saved) : 1;
  });

  const getTargetVolume = (baseVol = volume, song = currentSong) => {
    const { replayGain } = getSettings();
    if (replayGain && song && song.replayGain && song.replayGain.trackGain) {
      const db = parseFloat(song.replayGain.trackGain);
      const multiplier = Math.pow(10, db / 20);
      return Math.max(0, Math.min(1, baseVol * multiplier));
    }
    return baseVol;
  };
  
  const [queue, setQueue] = useState(() => {
    try { return JSON.parse(localStorage.getItem('neusonic_queue')) || []; } catch { return []; }
  });
  
  const [originalQueue, setOriginalQueue] = useState(() => {
    try { return JSON.parse(localStorage.getItem('neusonic_originalQueue')) || []; } catch { return []; }
  });
  
  const [currentIndex, setCurrentIndex] = useState(() => {
    const saved = localStorage.getItem('neusonic_currentIndex');
    return saved ? parseInt(saved, 10) : -1;
  });
  
  const [isShuffled, setIsShuffled] = useState(() => {
    return localStorage.getItem('neusonic_isShuffled') === 'true';
  });
  
  const [repeatMode, setRepeatMode] = useState(() => {
    return localStorage.getItem('neusonic_repeatMode') || 'none';
  });
  
  const [sleepTimerTarget, setSleepTimerTarget] = useState(null);
  const [stopAfterTrackId, setStopAfterTrackId] = useState(null);
  
  const currentSong = queue[currentIndex] || null;
  const volumeRef = useRef(volume);
  const currentSongRef = useRef(currentSong);
  const subsonicRef = useRef(subsonic);

  // Persist state changes
  useEffect(() => {
    localStorage.setItem('neusonic_queue', JSON.stringify(queue));
    localStorage.setItem('neusonic_originalQueue', JSON.stringify(originalQueue));
    localStorage.setItem('neusonic_currentIndex', currentIndex.toString());
    localStorage.setItem('neusonic_isShuffled', isShuffled.toString());
    localStorage.setItem('neusonic_repeatMode', repeatMode);
    localStorage.setItem('neusonic_volume', volume.toString());
  }, [queue, originalQueue, currentIndex, isShuffled, repeatMode, volume]);

  useEffect(() => {
    if (!sleepTimerTarget) return;
    
    const timeRemaining = sleepTimerTarget - Date.now();
    if (timeRemaining <= 0) {
      getActiveAudio().pause();
      setIsPlaying(false);
      setSleepTimerTarget(null);
      return;
    }

    const timeoutId = setTimeout(() => {
      getActiveAudio().pause();
      setIsPlaying(false);
      setSleepTimerTarget(null);
    }, timeRemaining);

    return () => clearTimeout(timeoutId);
  }, [sleepTimerTarget]);

  useEffect(() => {
    if (!sourcesInitialized.current) {
      audioRef1.current.crossOrigin = "anonymous";
      audioRef2.current.crossOrigin = "anonymous";

      const advancedEngine = localStorage.getItem('neusonic_advancedEngine') === 'true';
      
      if (advancedEngine) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          try {
            const ctx = new AudioContext();
            const source1 = ctx.createMediaElementSource(audioRef1.current);
            const source2 = ctx.createMediaElementSource(audioRef2.current);

            const preamp = ctx.createGain();
            const savedPreamp = parseFloat(localStorage.getItem('neusonic_preamp') || '0');
            preamp.gain.value = Math.pow(10, savedPreamp / 20);

            const frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
            const eqBands = {};
            let savedBands = {};
            try { savedBands = JSON.parse(localStorage.getItem('neusonic_eqBands')) || {}; } catch (e) {}

            let lastNode = preamp;
            
            frequencies.forEach(freq => {
              const filter = ctx.createBiquadFilter();
              filter.type = freq === 31 ? 'lowshelf' : freq === 16000 ? 'highshelf' : 'peaking';
              filter.frequency.value = freq;
              filter.Q.value = 1.414;
              filter.gain.value = savedBands[freq] || 0;
              eqBands[freq] = filter;
              
              lastNode.connect(filter);
              lastNode = filter;
            });

            const limiter = ctx.createDynamicsCompressor();
            limiter.threshold.value = -1;
            limiter.knee.value = 0;
            limiter.ratio.value = 20;
            limiter.attack.value = 0.005;
            limiter.release.value = 0.050;
            
            const limiterEnabled = localStorage.getItem('neusonic_limiterEnabled') !== 'false';
            
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            
            if (limiterEnabled) {
              lastNode.connect(limiter);
              limiter.connect(analyser);
            } else {
              lastNode.connect(analyser);
            }

            const gaplessGain = ctx.createGain();
            analyser.connect(gaplessGain);
            gaplessGain.connect(ctx.destination);
            
            source1.connect(preamp);
            source2.connect(preamp);

            audioCtxRef.current = ctx;
            analyserRef.current = analyser;
            gainNodeRef.current = gaplessGain;
            preampNodeRef.current = preamp;
            limiterNodeRef.current = limiter;
            eqBandNodesRef.current = eqBands;

            limiterNodeRef.current._reconnect = (enabled) => {
               const lastEq = eqBands[16000];
               lastEq.disconnect();
               limiter.disconnect();
               if (enabled) {
                 lastEq.connect(limiter);
                 limiter.connect(analyser);
               } else {
                 lastEq.connect(analyser);
               }
            };
          } catch (e) {
            console.error("Web Audio API error", e);
          }
        }
      }
      
      sourcesInitialized.current = true;
    }
  }, []);

  const analyzeAudio = () => {
    if (!analyserRef.current || !audioCtxRef.current || !getActiveAudio()) {
      animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      return;
    }
    
    const audio = getActiveAudio();
    const { skipSilence } = getSettings();
    
    if (audio.paused || !skipSilence || !audio.duration || document.hidden) {
      if (gainNodeRef.current) gainNodeRef.current.gain.value = 1;
      if (audio.playbackRate !== 1.0) audio.playbackRate = 1.0;
      animationFrameRef.current = requestAnimationFrame(analyzeAudio);
      return;
    }

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteTimeDomainData(dataArray);
    
    let sumSquares = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const val = (dataArray[i] - 128) / 128;
      sumSquares += val * val;
    }
    const rms = Math.sqrt(sumSquares / dataArray.length);
    const isSilent = rms < 0.01;

    // Start Phase skipping
    if (silenceStartPhaseRef.current && !silenceStartBypassRef.current) {
      if (audio.currentTime < 3) {
        if (isSilent) {
          audio.playbackRate = 4.0;
          if (gainNodeRef.current) gainNodeRef.current.gain.value = 0;
        } else {
          silenceStartPhaseRef.current = false;
          audio.playbackRate = 1.0;
          if (gainNodeRef.current) gainNodeRef.current.gain.value = 1;
        }
      } else {
        silenceStartBypassRef.current = true;
        silenceStartPhaseRef.current = false;
        audio.playbackRate = 1.0;
        if (gainNodeRef.current) gainNodeRef.current.gain.value = 1;
      }
    } else if (gainNodeRef.current && gainNodeRef.current.gain.value === 0) {
       gainNodeRef.current.gain.value = 1;
    }

    // End Phase skipping
    if (!silenceStartPhaseRef.current && audio.currentTime > 5 && audio.duration - audio.currentTime < 15) {
      if (isSilent) {
        silenceEndCounterRef.current += 1;
        if (silenceEndCounterRef.current >= 90) { // ~1.5s at 60fps
           silenceEndCounterRef.current = 0;
           if (handlersRef.current.handleNext && !audio._silenceSkipped) {
             audio._silenceSkipped = true;
             handlersRef.current.handleNext(true);
           }
        }
      } else {
        silenceEndCounterRef.current = 0;
      }
    } else {
      silenceEndCounterRef.current = 0;
    }

    animationFrameRef.current = requestAnimationFrame(analyzeAudio);
  };

  useEffect(() => {
    analyzeAudio();
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancelFade = (audioEl) => {
    if (!audioEl) return;
    if (audioEl._fadeInterval) {
      clearInterval(audioEl._fadeInterval);
      audioEl._fadeInterval = null;
    }
    audioEl._fadeId = (audioEl._fadeId || 0) + 1;
    audioEl._isFadingOut = false;
  };

  const fadeVolume = (audioEl, targetVol, durationMs) => {
    cancelFade(audioEl);
    const fadeId = audioEl._fadeId;

    return new Promise(resolve => {
      if (durationMs <= 0) {
        audioEl.volume = targetVol;
        resolve(true);
        return;
      }

      const startVol = audioEl.volume;
      const startTime = Date.now();

      audioEl._fadeInterval = setInterval(() => {
        if (audioEl._fadeId !== fadeId) {
          clearInterval(audioEl._fadeInterval);
          audioEl._fadeInterval = null;
          resolve(false);
          return;
        }

        const elapsed = Date.now() - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const newVol = Math.max(0, Math.min(1, startVol + ((targetVol - startVol) * progress)));
        audioEl.volume = newVol;

        if (progress >= 1 || newVol === targetVol) {
          clearInterval(audioEl._fadeInterval);
          audioEl._fadeInterval = null;
          audioEl.volume = targetVol;
          resolve(true);
        }
      }, 30);
    });
  };

  useEffect(() => {
    const updatePositionState = (dur = duration, pos = currentTime) => {
      if ('mediaSession' in navigator && navigator.mediaSession.setPositionState) {
        if (Number.isFinite(dur) && dur > 0) {
          try {
            const safePos = Number.isFinite(pos) ? Math.min(Math.max(0, pos), dur) : 0;
            navigator.mediaSession.setPositionState({
              duration: dur,
              playbackRate: 1.0,
              position: safePos
            });
          } catch (e) { }
        }
      }
    };

    const attachListeners = (audio) => {
      const onTimeUpdate = (e) => {
        if (e.target !== getActiveAudio()) return;
        setCurrentTime(audio.currentTime);
        
        if (Math.abs(audio.currentTime - lastTimeSave.current) > 5) {
          localStorage.setItem('neusonic_currentTime', audio.currentTime.toString());
          lastTimeSave.current = audio.currentTime;
        }

        // History Tracking (> 30s)
        if (audio.currentTime >= 30 && !audio._historyTracked && currentSong) {
          audio._historyTracked = true;
          try {
            const history = JSON.parse(localStorage.getItem('neusonic_history') || '[]');
            const now = new Date();
            const lastEntry = history.find(e => e.song.id === currentSong.id);
            let shouldAdd = true;
            
            if (lastEntry) {
              const lastPlayed = new Date(lastEntry.playedAt);
              if ((now - lastPlayed) / 1000 < 30) {
                shouldAdd = false;
              }
            }

            if (shouldAdd) {
              const entry = { song: currentSong, playedAt: now.toISOString() };
              history.unshift(entry);
              localStorage.setItem('neusonic_history', JSON.stringify(history.slice(0, 500)));
            }
          } catch(e) {
            console.error("Failed to save history", e);
          }
        }

        // Scrobbling (> 50% or 4 minutes)
        if (audio.duration > 0 && currentSong && subsonic) {
          const scrobbleThreshold = Math.min(audio.duration / 2, 240);
          if (audio.currentTime >= scrobbleThreshold && !audio._scrobbleTracked) {
            audio._scrobbleTracked = true;
            if (localStorage.getItem('neusonic_scrobbleEnabled') !== 'false') {
              subsonic.scrobble(currentSong.id, true).catch(e => console.warn("Scrobble failed", e));
            }
          }
        }

        // Crossfade check
        const { crossfadeSecs } = getSettings();
        if (crossfadeSecs > 0 && audio.duration > 0 && !audio.paused) {
          const timeRemaining = audio.duration - audio.currentTime;
          if (timeRemaining <= crossfadeSecs && !audio._crossfadeTriggered) {
            audio._crossfadeTriggered = true;
            if (handlersRef.current.handleNext) {
              handlersRef.current.handleNext(true); // true = natural crossfade
            }
          }
        }
      };
      
      const onDurationChange = (e) => { 
        if (e.target !== getActiveAudio()) return;
        setDuration(audio.duration); 
        updatePositionState(audio.duration, audio.currentTime); 
      };
      
      const onEnded = (e) => { 
        if (e.target !== getActiveAudio()) return;
        if (handlersRef.current.handleNext) handlersRef.current.handleNext(); 
      };
      
      const onPlay = (e) => { 
        if (e.target !== getActiveAudio()) return;
        setIsPlaying(true); 
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
        updatePositionState(audio.duration, audio.currentTime); 
      };
      
      const onPause = (e) => { 
        if (e.target !== getActiveAudio()) return;
        setIsPlaying(false); 
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        updatePositionState(audio.duration, audio.currentTime); 
      };
      
      const onSeeked = (e) => { 
        if (e.target !== getActiveAudio()) return;
        updatePositionState(audio.duration, audio.currentTime); 
      };

      audio.addEventListener('timeupdate', onTimeUpdate);
      audio.addEventListener('durationchange', onDurationChange);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('play', onPlay);
      audio.addEventListener('pause', onPause);
      audio.addEventListener('seeked', onSeeked);

      return () => {
        audio.removeEventListener('timeupdate', onTimeUpdate);
        audio.removeEventListener('durationchange', onDurationChange);
        audio.removeEventListener('ended', onEnded);
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('seeked', onSeeked);
      };
    };

    const cleanup1 = attachListeners(audioRef1.current);
    const cleanup2 = attachListeners(audioRef2.current);

    return () => {
      cleanup1();
      cleanup2();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, queue, repeatMode]);

  // Infinite Queue Logic
  useEffect(() => {
    const { infiniteQueue, lastfmApiKey } = getSettings();
    
    if (infiniteQueue && queue.length > 0 && subsonic) {
      // Trigger if at penultimate song, or if queue has only 1 song
      if (currentIndex >= queue.length - 2 || queue.length === 1) {
        const targetSong = queue[currentIndex];
        
        if (targetSong && infiniteQueueFetchedForIdRef.current !== targetSong.id && !isFetchingInfiniteQueue.current) {
          isFetchingInfiniteQueue.current = true;
          infiniteQueueFetchedForIdRef.current = targetSong.id;
          
          const fetchRelated = async () => {
             try {
                let newSongs = [];
                const engine = localStorage.getItem('neusonic_infiniteQueueEngine') || 'lastfm';
                
                let similars = [];
                if (engine === 'lastfm' && lastfmApiKey) {
                   const lastfm = new LastfmService(lastfmApiKey);
                   similars = await lastfm.getSimilarTracks(targetSong.artist, targetSong.title, 50);
                } else if (engine === 'spotify') {
                   const clientId = localStorage.getItem('neusonic_spotifyClientId');
                   const clientSecret = localStorage.getItem('neusonic_spotifyClientSecret');
                   if (clientId && clientSecret) {
                      const spotify = new SpotifyService(clientId, clientSecret);
                      const results = await spotify.getRecommendations(targetSong.title, targetSong.artist, 50);
                      similars = results.map(t => ({ name: t.title, artist: { name: t.artist } }));
                   }
                } else if (engine === 'ytmusic') {
                   const ytmusic = new YTMusicService();
                   const results = await ytmusic.getRecommendations(targetSong.title, targetSong.artist);
                   similars = results.map(t => ({ name: t.title, artist: { name: t.artist } }));
                }
                
                if (similars && similars.length > 0) {
                   for (const track of similars) {
                      if (newSongs.length >= 10) break; // Need a batch of 10
                      try {
                        const res = await subsonic.search(`${track.artist.name} ${track.name}`);
                        if (res && res.song && res.song.length > 0) {
                           const match = res.song.find(s => 
                             s.title.toLowerCase().includes(track.name.toLowerCase()) || 
                             track.name.toLowerCase().includes(s.title.toLowerCase())
                           );
                           if (match && !queue.find(q => q.id === match.id) && !newSongs.find(q => q.id === match.id)) {
                              newSongs.push(match);
                           }
                        }
                      } catch (e) {
                        // Ignore search errors for individual tracks
                      }
                   }
                }
                
                // Fallback: Same artist random songs
                if (newSongs.length === 0) {
                   const artistSongs = await subsonic.getArtistSongs(targetSong.artistId || targetSong.artistId, 30);
                   const unplayed = artistSongs.filter(s => !queue.find(q => q.id === s.id));
                   newSongs = unplayed.sort(() => Math.random() - 0.5).slice(0, 10);
                   
                   // Final fallback: completely random
                   if (newSongs.length === 0) {
                      const randoms = await subsonic.getRandomSongs(10);
                      newSongs = randoms.filter(s => !queue.find(q => q.id === s.id));
                   }
                }
                
                if (newSongs.length > 0) {
                   const songsWithIds = newSongs.map((s, i) => ({ ...s, queueId: `${s.id}-iq-${Date.now()}-${i}` }));
                   setQueue(prev => [...prev, ...songsWithIds]);
                   setOriginalQueue(prev => [...prev, ...songsWithIds]);
                }
             } catch (e) {
                console.error("Infinite queue fetch failed", e);
             } finally {
                isFetchingInfiniteQueue.current = false;
             }
          };
          
          fetchRelated();
        }
      }
    }
  }, [currentIndex, queue.length, subsonic]);

  useEffect(() => {
    if (currentSong && subsonic) {
      const url = subsonic.getStreamUrl(currentSong.id);
      const prevAudio = getActiveAudio();
      
      if (isInitialLoad.current || !prevAudio.src) {
        prevAudio.src = url;
        prevAudio._historyTracked = false;
        prevAudio._scrobbleTracked = false;
        prevAudio.volume = getTargetVolume(volume, currentSong);
        const savedTime = localStorage.getItem('neusonic_currentTime');
        if (savedTime) {
          prevAudio.currentTime = parseFloat(savedTime);
          setCurrentTime(parseFloat(savedTime));
        }
        isInitialLoad.current = false;
        return; // Skip auto-play on initial load
      }

      if (prevAudio.src !== url && prevAudio.src && !prevAudio.src.endsWith(url)) {
        const { crossfadeSecs, skipSilence } = getSettings();
        
        if (crossfadeSecs > 0 && prevAudio.currentTime > 0 && !prevAudio.paused) {
           // Switch active audio
           activeAudioIndex.current = activeAudioIndex.current === 0 ? 1 : 0;
           const newAudio = getActiveAudio();
           
           newAudio._crossfadeTriggered = false;
           newAudio._historyTracked = false;
           newAudio._scrobbleTracked = false;
           newAudio._silenceSkipped = false;
           silenceStartPhaseRef.current = true;
           silenceStartBypassRef.current = false;
           silenceEndCounterRef.current = 0;
           if (skipSilence && gainNodeRef.current) gainNodeRef.current.gain.value = 0;
           
           cancelFade(newAudio);
           newAudio.src = url;
           newAudio.currentTime = 0;
           newAudio.volume = 0;
           
           if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
             audioCtxRef.current.resume().catch(() => {});
           }
           newAudio.play().then(() => {
             if (audioCtxRef.current && audioCtxRef.current.state !== 'running') audioCtxRef.current.resume().catch(() => {});
           }).catch(e => console.error("Playback prevented", e));
           fadeVolume(newAudio, getTargetVolume(volume, currentSong), crossfadeSecs * 1000);
           
           fadeVolume(prevAudio, 0, crossfadeSecs * 1000).then((completed) => {
             if (completed) {
               prevAudio.pause();
               prevAudio.src = '';
             }
           });
        } else {
           // Normal instant switch or previous track was paused
           cancelFade(prevAudio);
           prevAudio._crossfadeTriggered = false;
           prevAudio._historyTracked = false;
           prevAudio._scrobbleTracked = false;
           prevAudio._silenceSkipped = false;
           silenceStartPhaseRef.current = true;
           silenceStartBypassRef.current = false;
           silenceEndCounterRef.current = 0;
           if (skipSilence && gainNodeRef.current) gainNodeRef.current.gain.value = 0;
           
           prevAudio.src = url;
           prevAudio.volume = getTargetVolume(volume, currentSong);
           if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
             audioCtxRef.current.resume().catch(() => {});
           }
           prevAudio.play().then(() => {
             if (audioCtxRef.current && audioCtxRef.current.state !== 'running') audioCtxRef.current.resume().catch(() => {});
           }).catch(e => console.error("Playback prevented", e));
        }
      } else if (prevAudio.src !== url) {
        prevAudio._historyTracked = false;
        prevAudio._scrobbleTracked = false;
        prevAudio._silenceSkipped = false;
        silenceStartPhaseRef.current = true;
        silenceStartBypassRef.current = false;
        silenceEndCounterRef.current = 0;
        
        const { skipSilence } = getSettings();
        if (skipSilence && gainNodeRef.current) gainNodeRef.current.gain.value = 0;
        
        prevAudio.src = url;
      }

    }
  }, [currentSong, subsonic]);

  // Sync latest handlers and refs
  useEffect(() => {
    volumeRef.current = volume;
    currentSongRef.current = currentSong;
    subsonicRef.current = subsonic;
    handlersRef.current = { handleNext, handlePrev, togglePlayPause, playPlayback, pausePlayback, seek };
  });

  // Listen for EQ changes to update Advanced Engine in real-time
  useEffect(() => {
    const handleEqChange = () => {
      if (!audioCtxRef.current || !preampNodeRef.current || !eqBandNodesRef.current) return;
      
      const savedPreamp = parseFloat(localStorage.getItem('neusonic_preamp') || '0');
      preampNodeRef.current.gain.value = Math.pow(10, savedPreamp / 20);

      let savedBands = {};
      try { savedBands = JSON.parse(localStorage.getItem('neusonic_eqBands')) || {}; } catch (e) {}
      
      const frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
      frequencies.forEach(freq => {
        if (eqBandNodesRef.current[freq]) {
          eqBandNodesRef.current[freq].gain.value = savedBands[freq] || 0;
        }
      });

      if (limiterNodeRef.current && limiterNodeRef.current._reconnect) {
        const limiterEnabled = localStorage.getItem('neusonic_limiterEnabled') !== 'false';
        limiterNodeRef.current._reconnect(limiterEnabled);
      }
    };
    
    // Also re-apply volume in case ReplayGain was toggled
    const handleSettingsChange = () => {
      handleEqChange();
      getActiveAudio().volume = getTargetVolume(volume, currentSong);
      getInactiveAudio().volume = getTargetVolume(volume, currentSong);
    };

    window.addEventListener('neusonic_eq_changed', handleSettingsChange);
    return () => window.removeEventListener('neusonic_eq_changed', handleSettingsChange);
  }, [volume, currentSong]);

  // Setup Media Session API (Browser)
  useEffect(() => {
    if (currentSong && subsonic && 'mediaSession' in navigator) {
      const artwork = currentSong.coverArt ? [
        { src: subsonic.getCoverArtUrl(currentSong.coverArt, 96), sizes: '96x96', type: 'image/jpeg' },
        { src: subsonic.getCoverArtUrl(currentSong.coverArt, 128), sizes: '128x128', type: 'image/jpeg' },
        { src: subsonic.getCoverArtUrl(currentSong.coverArt, 192), sizes: '192x192', type: 'image/jpeg' },
        { src: subsonic.getCoverArtUrl(currentSong.coverArt, 256), sizes: '256x256', type: 'image/jpeg' },
        { src: subsonic.getCoverArtUrl(currentSong.coverArt, 384), sizes: '384x384', type: 'image/jpeg' },
        { src: subsonic.getCoverArtUrl(currentSong.coverArt, 512), sizes: '512x512', type: 'image/jpeg' },
      ] : [];

      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: currentSong.title || 'Unknown Title',
        artist: currentSong.artist || 'Unknown Artist',
        album: currentSong.album || 'Unknown Album',
        artwork
      });

      const activeAudio = getActiveAudio();
      navigator.mediaSession.playbackState = activeAudio.paused ? 'paused' : 'playing';

      navigator.mediaSession.setActionHandler('play', () => {
        if (handlersRef.current.playPlayback) handlersRef.current.playPlayback();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (handlersRef.current.pausePlayback) handlersRef.current.pausePlayback();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        if (handlersRef.current.pausePlayback) handlersRef.current.pausePlayback();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (handlersRef.current.handlePrev) handlersRef.current.handlePrev();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (handlersRef.current.handleNext) handlersRef.current.handleNext();
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (handlersRef.current.seek && details && typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
          handlersRef.current.seek(details.seekTime);
        }
      });
    }
  }, [currentSong, subsonic]);

  const playPlayback = () => {
    if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
      audioCtxRef.current.resume().catch(e => console.error("Could not resume AudioContext", e));
    }

    const audio = getActiveAudio();
    const song = currentSongRef.current;
    const sub = subsonicRef.current;
    const { gradualPlayPause, skipSilence } = getSettings();
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const shouldFade = gradualPlayPause && !isMobile && !document.hidden;
    const targetVol = getTargetVolume(volumeRef.current, song);

    if (gainNodeRef.current && (document.hidden || !skipSilence || audio.currentTime >= 3 || silenceStartBypassRef.current)) {
      gainNodeRef.current.gain.value = 1;
    }

    if (!audio.src && song && sub) {
      audio.src = sub.getStreamUrl(song.id);
    }

    const wasFadingOut = !!audio._isFadingOut;
    cancelFade(audio);

    setIsPlaying(true);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';

    if (!audio.paused) {
      if (shouldFade && wasFadingOut) {
        fadeVolume(audio, targetVol, 500);
      } else {
        audio.volume = targetVol;
      }
      return;
    }

    audio.volume = shouldFade ? 0 : targetVol;

    const handlePlayError = (err) => {
      console.error("Playback error:", err);
      // If stream errored/disconnected while paused, reload at current position and retry once
      if (err?.name !== 'AbortError' && (audio.error || err?.name !== 'NotAllowedError') && song && sub) {
        const resumePos = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
        audio.src = sub.getStreamUrl(song.id);
        audio.load();
        if (resumePos > 0) {
          const restorePosition = () => {
            try {
              audio.currentTime = resumePos;
            } catch (restoreErr) {
              console.warn("Could not restore playback position", restoreErr);
            }
            audio.removeEventListener('loadedmetadata', restorePosition);
          };
          audio.addEventListener('loadedmetadata', restorePosition);
        }
        audio.volume = targetVol;
        audio.play().then(() => {
          if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
            audioCtxRef.current.resume().catch(() => {});
          }
          setIsPlaying(true);
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
        }).catch((retryErr) => {
          console.error("Playback retry failed:", retryErr);
          audio.volume = targetVol;
          setIsPlaying(false);
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        });
        return;
      }

      audio.volume = targetVol;
      setIsPlaying(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
          audioCtxRef.current.resume().catch(() => {});
        }
        setIsPlaying(true);
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      }).catch(handlePlayError);
    }

    if (shouldFade) {
      fadeVolume(audio, targetVol, 500);
    }
  };

  const pausePlayback = () => {
    const audio = getActiveAudio();
    const song = currentSongRef.current;
    const { gradualPlayPause } = getSettings();
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const shouldFade = gradualPlayPause && !isMobile && !document.hidden;
    const targetVol = getTargetVolume(volumeRef.current, song);

    cancelFade(audio);
    setIsPlaying(false);
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';

    if (audio.paused) {
      audio.volume = targetVol;
      return;
    }

    if (shouldFade) {
      audio._isFadingOut = true;
      fadeVolume(audio, 0, 500).then((completed) => {
        if (completed) {
          audio._isFadingOut = false;
          audio.pause();
          audio.volume = targetVol;
        }
      });
    } else {
      audio.pause();
    }
  };

  const togglePlayPause = () => {
    const audio = getActiveAudio();
    if (!audio.paused && !audio._isFadingOut) {
      pausePlayback();
    } else {
      playPlayback();
    }
  };

  const playSongFromQueue = (index) => {
    if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
      audioCtxRef.current.resume().catch(e => console.error(e));
    }
    setCurrentIndex(index);
  };

  const playList = (list, startIndex = 0) => {
    if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
      audioCtxRef.current.resume().catch(e => console.error(e));
    }
    isInitialLoad.current = false;
    const queueWithIds = list.map((s, i) => ({ ...s, queueId: s.queueId || `${s.id}-${Date.now()}-${i}` }));
    setOriginalQueue(queueWithIds);
    
    if (isShuffled) {
      const startSong = queueWithIds[startIndex];
      const remaining = queueWithIds.filter((s, i) => i !== startIndex);
      const shuffled = remaining.sort(() => Math.random() - 0.5);
      setQueue([startSong, ...shuffled]);
      setCurrentIndex(0);
    } else {
      setQueue(queueWithIds);
      setCurrentIndex(startIndex);
    }
  };

  const handleNext = (isNaturalCrossfade = false) => {
    if (currentSong && stopAfterTrackId === currentSong.queueId) {
      setStopAfterTrackId(null);
      getActiveAudio().pause();
      setIsPlaying(false);
      return;
    }

    if (repeatMode === 'one' && !isNaturalCrossfade) {
      const audio = getActiveAudio();
      audio.currentTime = 0;
      audio.play();
      return;
    }
    
    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (repeatMode === 'all') {
      setCurrentIndex(0);
    } else {
      if (isNaturalCrossfade) {
        // Natural end of queue, don't force next song
        getActiveAudio()._crossfadeTriggered = false;
      } else {
        setIsPlaying(false);
      }
    }
  };

  const handlePrev = () => {
    const audio = getActiveAudio();
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
    } else if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const toggleShuffle = () => {
    if (!isShuffled) {
      if (currentSong) {
        const remaining = originalQueue.filter(s => s.queueId !== currentSong.queueId);
        const shuffled = remaining.sort(() => Math.random() - 0.5);
        setQueue([currentSong, ...shuffled]);
        setCurrentIndex(0);
      } else {
        const shuffled = [...originalQueue].sort(() => Math.random() - 0.5);
        setQueue(shuffled);
        setCurrentIndex(0);
      }
      setIsShuffled(true);
    } else {
      setQueue([...originalQueue]);
      if (currentSong) {
        const newIndex = originalQueue.findIndex(s => s.queueId === currentSong.queueId);
        setCurrentIndex(newIndex !== -1 ? newIndex : 0);
      }
      setIsShuffled(false);
    }
  };

  const toggleRepeat = () => {
    setRepeatMode(prev => prev === 'none' ? 'all' : prev === 'all' ? 'one' : 'none');
  };

  const seek = (time) => {
    getActiveAudio().currentTime = time;
  };

  const changeVolume = (val) => {
    getActiveAudio().volume = val;
    setVolume(val);
  };

  const reorderQueue = (oldIndex, newIndex) => {
    setQueue(prevQueue => {
      const newQueue = [...prevQueue];
      const [movedItem] = newQueue.splice(oldIndex, 1);
      newQueue.splice(newIndex, 0, movedItem);
      return newQueue;
    });

    if (currentIndex === oldIndex) {
      setCurrentIndex(newIndex);
    } else if (oldIndex < currentIndex && newIndex >= currentIndex) {
      setCurrentIndex(currentIndex - 1);
    } else if (oldIndex > currentIndex && newIndex <= currentIndex) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const playNext = (song) => {
    const songWithId = { ...song, queueId: `${song.id}-${Date.now()}` };
    setQueue(prevQueue => {
      const newQueue = [...prevQueue];
      if (newQueue.length === 0) {
        setCurrentIndex(0);
        return [songWithId];
      }
      newQueue.splice(currentIndex + 1, 0, songWithId);
      return newQueue;
    });
    setOriginalQueue(prev => [...prev, songWithId]);
  };

  const addToQueue = (song) => {
    const songWithId = { ...song, queueId: `${song.id}-${Date.now()}` };
    setQueue(prevQueue => {
      if (prevQueue.length === 0) setCurrentIndex(0);
      return [...prevQueue, songWithId];
    });
    setOriginalQueue(prev => [...prev, songWithId]);
  };

  // Pre-load lyrics when song changes
  useEffect(() => {
    if (currentSong) {
      setIsLyricsLoading(true);
      setLyricsData({ plain: '', synced: [] });
      fetchLyrics(currentSong.title, currentSong.artist, currentSong.album)
        .then(data => {
          if (data) {
            let synced = [];
            if (data.syncedLyrics) {
              const lines = data.syncedLyrics.split('\n');
              const regex = /\[(\d{2}):(\d{2}\.\d{2})\](.*)/;
              lines.forEach(line => {
                const match = line.match(regex);
                if (match) {
                  const m = parseInt(match[1], 10);
                  const s = parseFloat(match[2]);
                  synced.push({ time: m * 60 + s, text: match[3].trim() });
                }
              });
            }
            setLyricsData({ 
              plain: data.plainLyrics || 'No lyrics found for this song.', 
              synced 
            });
          } else {
            setLyricsData({ plain: 'No lyrics found for this song.', synced: [] });
          }
          setIsLyricsLoading(false);
        })
        .catch(() => {
          setLyricsData({ plain: 'Failed to load lyrics.', synced: [] });
          setIsLyricsLoading(false);
        });
    } else {
      setLyricsData({ plain: 'No song playing.', synced: [] });
      setIsLyricsLoading(false);
    }
  }, [currentSong]);

  return (
    <PlayerContext.Provider value={{
      currentSong, queue, isPlaying, currentTime, duration, volume, isShuffled, repeatMode, currentIndex,
      sleepTimerTarget, setSleepTimerTarget, stopAfterTrackId, setStopAfterTrackId, lyricsData, isLyricsLoading,
      togglePlayPause, handleNext, handlePrev, playList, playSongFromQueue, toggleShuffle, toggleRepeat, seek, changeVolume, reorderQueue, playNext, addToQueue
    }}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => useContext(PlayerContext);

