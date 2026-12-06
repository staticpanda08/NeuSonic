import React, { useEffect } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, ChevronRight, Sliders, Volume2, AudioLines } from 'lucide-react';
import GlassCard from '../../components/GlassCard/GlassCard';
import { useEQ } from '../../contexts/EQContext';

const SettingsPlayback = () => {
  const navigate = useDelayedNavigate();
  const { advancedEngine, setAdvancedEngine, replayGain, setReplayGain } = useEQ();

  const [gradualPlayPause, setGradualPlayPause] = React.useState(() => localStorage.getItem('neusonic_gradualPlayPause') !== 'false');
  const [crossfadeDuration, setCrossfadeDuration] = React.useState(() => {
    const saved = localStorage.getItem('neusonic_crossfadeDuration');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [skipSilence, setSkipSilence] = React.useState(() => localStorage.getItem('neusonic_skipSilence') !== 'false');
  const [infiniteQueue, setInfiniteQueue] = React.useState(() => localStorage.getItem('neusonic_infiniteQueue') !== 'false');
  const [infiniteQueueEngine, setInfiniteQueueEngine] = React.useState(() => localStorage.getItem('neusonic_infiniteQueueEngine') || 'lastfm');
  const [lastfmApiKey, setLastfmApiKey] = React.useState(() => localStorage.getItem('neusonic_lastfmApiKey') || '');
  const [spotifyClientId, setSpotifyClientId] = React.useState(() => localStorage.getItem('neusonic_spotifyClientId') || '');
  const [spotifyClientSecret, setSpotifyClientSecret] = React.useState(() => localStorage.getItem('neusonic_spotifyClientSecret') || '');

  const [scrobbleEnabled, setScrobbleEnabled] = React.useState(() => localStorage.getItem('neusonic_scrobbleEnabled') !== 'false');

  useEffect(() => {
    localStorage.setItem('neusonic_gradualPlayPause', gradualPlayPause);
    localStorage.setItem('neusonic_crossfadeDuration', crossfadeDuration);
    localStorage.setItem('neusonic_skipSilence', skipSilence);
    localStorage.setItem('neusonic_infiniteQueue', infiniteQueue);
    localStorage.setItem('neusonic_infiniteQueueEngine', infiniteQueueEngine);
    localStorage.setItem('neusonic_lastfmApiKey', lastfmApiKey);
    localStorage.setItem('neusonic_spotifyClientId', spotifyClientId);
    localStorage.setItem('neusonic_spotifyClientSecret', spotifyClientSecret);
    localStorage.setItem('neusonic_scrobbleEnabled', scrobbleEnabled);
    window.dispatchEvent(new Event('neusonic_settings_changed'));
  }, [gradualPlayPause, crossfadeDuration, skipSilence, infiniteQueue, infiniteQueueEngine, lastfmApiKey, spotifyClientId, spotifyClientSecret, scrobbleEnabled]);

  return (
    <div className="pb-24 pt-4 px-4 min-h-screen">
      <div className="flex items-center mb-8 sticky top-0 pt-4 pb-2 z-10">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
        <h1 className="text-3xl font-bold">Playback</h1>
      </div>

      <div className="space-y-4">
        {/* Core Audio Architecture Section */}
        <GlassCard className="p-4 space-y-4">
          <div className="flex items-center space-x-3 text-blue-400 mb-2">
            <AudioLines size={24} />
            <h2 className="text-xl font-semibold">Engine Mode</h2>
          </div>

          <div className="flex items-center justify-between">
            <div className="pr-4">
              <h3 className="font-medium text-white text-sm">Advanced Audio Engine</h3>
              <p className="text-[10px] text-gray-400 mt-1">Enable custom internal DSP. <span className="text-orange-400">Warning: Bypasses Android system-level EQs and effects.</span></p>
            </div>
            <button 
              onClick={() => {
                const newVal = !advancedEngine;
                setAdvancedEngine(newVal);
                if (window.confirm('Switching the Audio Engine requires restarting the app.\n\nRestart now?')) {
                  window.location.reload();
                }
              }}
              className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${advancedEngine ? 'bg-blue-500' : 'bg-gray-600'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: advancedEngine ? 'translateX(26px)' : 'translateX(2px)' }} />
            </button>
          </div>
        </GlassCard>

        {/* Features dependent on Engine Mode */}
        {advancedEngine ? (
          <GlassCard className="p-4 space-y-4">
            <div className="flex items-center space-x-3 text-pink-400 mb-2">
              <Sliders size={24} />
              <h2 className="text-xl font-semibold">Advanced DSP</h2>
            </div>

            <button
              onClick={() => navigate('/settings/eq')}
              className="w-full flex items-center justify-between p-2 rounded-lg border border-white/5"
            >
              <div className="text-left">
                <h3 className="font-medium text-white text-sm">10-Band Equalizer</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">Customize frequencies, Limiter, and Preamp gain</p>
              </div>
              <ChevronRight size={20} className="text-gray-500" />
            </button>

            <div className="flex items-center justify-between pt-2 border-t border-white/5">
              <div>
                <h3 className="font-medium text-white text-sm">Gapless Playback</h3>
                <p className="text-[10px] text-gray-400">Intelligently skip pure silence at start/end of tracks</p>
              </div>
              <button 
                onClick={() => setSkipSilence(!skipSilence)}
                className={`w-10 h-5 rounded-full transition-colors relative flex-shrink-0 ${skipSilence ? 'bg-pink-500' : 'bg-gray-600'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: skipSilence ? 'translateX(22px)' : 'translateX(2px)' }} />
              </button>
            </div>
          </GlassCard>
        ) : (
          <GlassCard className="p-4 space-y-4">
            <div className="flex items-center space-x-3 text-green-400 mb-2">
              <Volume2 size={24} />
              <h2 className="text-xl font-semibold">Native Enhancements</h2>
            </div>

            <div className="flex items-center justify-between">
              <div className="pr-4">
                <h3 className="font-medium text-white text-sm">ReplayGain (Smart Volume)</h3>
                <p className="text-[10px] text-gray-400 mt-1">Normalizes track volume natively. <br/><span className="text-[9px] opacity-70">Requires your server to provide replayGain metadata.</span></p>
              </div>
              <button 
                onClick={() => setReplayGain(!replayGain)}
                className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${replayGain ? 'bg-green-500' : 'bg-gray-600'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: replayGain ? 'translateX(26px)' : 'translateX(2px)' }} />
              </button>
            </div>
          </GlassCard>
        )}

        <GlassCard className="p-4 space-y-4">
          <div className="flex items-center space-x-3 text-purple-400 mb-4">
            <Sliders size={24} />
            <h2 className="text-xl font-semibold">General</h2>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-white text-sm">Scrobble to Last.fm</h3>
              <p className="text-[10px] text-gray-400">Sync playback history (Requires Server Setup)</p>
            </div>
            <button 
              onClick={() => setScrobbleEnabled(!scrobbleEnabled)}
              className={`w-10 h-5 rounded-full transition-colors relative flex-shrink-0 ${scrobbleEnabled ? 'bg-purple-500' : 'bg-gray-600'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: scrobbleEnabled ? 'translateX(22px)' : 'translateX(2px)' }} />
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <div>
              <h3 className="font-medium text-white text-sm">Gradual Play/Pause</h3>
              <p className="text-[10px] text-gray-400">Smooth fade in/out when pausing (Desktop only)</p>
            </div>
            <button 
              onClick={() => setGradualPlayPause(!gradualPlayPause)}
              className={`w-10 h-5 rounded-full transition-colors relative flex-shrink-0 ${gradualPlayPause ? 'bg-purple-500' : 'bg-gray-600'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: gradualPlayPause ? 'translateX(22px)' : 'translateX(2px)' }} />
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <div>
              <h3 className="font-medium text-white text-sm">Infinite Queue</h3>
              <p className="text-[10px] text-gray-400">Autoplay similar tracks when queue ends</p>
            </div>
            <button 
              onClick={() => setInfiniteQueue(!infiniteQueue)}
              className={`w-10 h-5 rounded-full transition-colors relative flex-shrink-0 ${infiniteQueue ? 'bg-purple-500' : 'bg-gray-600'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: infiniteQueue ? 'translateX(22px)' : 'translateX(2px)' }} />
            </button>
          </div>

          {infiniteQueue && (
            <div className="pt-2 pb-1 space-y-4 transition-all duration-300 ease-in-out">
              <div>
                <label className="block text-[10px] font-medium mb-1 text-gray-400">Recommendation Engine</label>
                <select 
                  value={infiniteQueueEngine} 
                  onChange={(e) => setInfiniteQueueEngine(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 transition-colors"
                >
                  <option value="lastfm">Last.fm</option>
                  <option value="spotify">Spotify</option>
                  <option value="ytmusic">YouTube Music</option>
                </select>
              </div>

              {infiniteQueueEngine === 'lastfm' && (
                <div>
                  <label className="block text-[10px] font-medium mb-1 text-gray-400">Last.fm API Key</label>
                  <input 
                    type="text" 
                    value={lastfmApiKey}
                    onChange={(e) => setLastfmApiKey(e.target.value)}
                    placeholder="Required for Last.fm recommendations"
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              )}

              {infiniteQueueEngine === 'spotify' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-[10px] font-medium mb-1 text-gray-400">Spotify Client ID</label>
                    <input 
                      type="text" 
                      value={spotifyClientId}
                      onChange={(e) => setSpotifyClientId(e.target.value)}
                      placeholder="Required for Spotify recommendations"
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-green-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium mb-1 text-gray-400">Spotify Client Secret</label>
                    <input 
                      type="password" 
                      value={spotifyClientSecret}
                      onChange={(e) => setSpotifyClientSecret(e.target.value)}
                      placeholder="Required for Spotify recommendations"
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-green-500 transition-colors"
                    />
                  </div>
                </div>
              )}
              
              {infiniteQueueEngine === 'ytmusic' && (
                <div>
                  <p className="text-[10px] text-red-400">YouTube Music uses an unauthenticated wrapper. No keys needed, but it may be rate-limited.</p>
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-white/5">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-medium text-white text-sm">Crossfade Duration</h3>
              <span className="text-xs text-blue-400 font-medium">{crossfadeDuration > 0 ? `${crossfadeDuration}s` : 'Off'}</span>
            </div>
            <input 
              type="range" 
              min="0" max="15" step="1" 
              value={crossfadeDuration} 
              onChange={(e) => setCrossfadeDuration(parseInt(e.target.value))}
              className="w-full accent-blue-500 bg-white/10 rounded-lg h-1 appearance-none cursor-pointer"
            />
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default SettingsPlayback;
