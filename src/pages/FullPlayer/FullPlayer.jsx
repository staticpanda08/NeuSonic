import React, { useState, useEffect } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronDown, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, ListMusic, Mic2, MoreVertical, Clock } from 'lucide-react';
import { usePlayer } from '../../contexts/PlayerContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import Lyrics from '../Lyrics/Lyrics';
import Queue from '../Queue/Queue';

const FullPlayer = () => {
  const { openOptions } = useSongOptions();

  const [sleepTimerRemaining, setSleepTimerRemaining] = useState(null);
  const [rightPane, setRightPane] = useState('lyrics');

  const { 
    currentSong, isPlaying, togglePlayPause, handleNext, handlePrev, 
    currentTime, duration, seek, isShuffled, toggleShuffle, repeatMode, toggleRepeat,
    sleepTimerTarget
  } = usePlayer();
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();

  useEffect(() => {
    if (!sleepTimerTarget) {
      setSleepTimerRemaining(null);
      return;
    }
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((sleepTimerTarget - Date.now()) / 1000));
      setSleepTimerRemaining(remaining);
      if (remaining <= 0) clearInterval(interval);
    }, 1000);
    
    setSleepTimerRemaining(Math.max(0, Math.ceil((sleepTimerTarget - Date.now()) / 1000)));
    
    return () => clearInterval(interval);
  }, [sleepTimerTarget]);

  const formatSleepTimer = (seconds) => {
    if (seconds === null || seconds <= 0) return '';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleLyricsClick = () => {
    if (window.innerWidth >= 768) {
      setRightPane('lyrics');
    } else {
      navigate('/lyrics');
    }
  };

  const handleQueueClick = () => {
    if (window.innerWidth >= 768) {
      setRightPane('queue');
    } else {
      navigate('/queue');
    }
  };

  if (!currentSong) return <div className="p-8">No song playing.</div>;

  const coverUrl = subsonic?.getCoverArtUrl(currentSong.coverArt, 600);

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00';
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60).toString().padStart(2, '0');
    return `${min}:${sec}`;
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex flex-col bg-cover bg-center transition-all duration-500 overflow-hidden"
      style={{ backgroundImage: `url(${coverUrl})`, height: '100dvh' }}
    >
      {/* Heavy blur overlay */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-3xl"></div>

      {/* Content */}
      <div className="relative z-10 flex flex-col md:flex-row h-full p-6 pt-8 pb-6 md:gap-12 md:max-w-7xl md:mx-auto w-full">
        
        {/* Left Side (Controls & Cover) */}
        <div className="flex flex-col flex-1 h-full md:max-w-md mx-auto md:mx-0 w-full relative">
          
          {/* Top Header */}
          <div className="relative flex items-center justify-center w-full mb-6 md:mb-10 min-h-[48px]">
            <button onClick={() => navigate(-1)} className="p-2 rounded-full text-white absolute left-[-8px] md:left-[-16px]">
              <ChevronDown size={32} />
            </button>
            <div className="text-center px-12">
              <p className="text-xs text-gray-300 uppercase tracking-widest font-semibold">Playing From</p>
              <p className="text-sm font-medium text-white truncate max-w-[200px] mx-auto">{currentSong.album}</p>
            </div>
            
            <div className="absolute right-[-8px] md:right-[-16px]">
              <button 
                onClick={() => openOptions(currentSong)} 
                className={`p-2 rounded-full text-white flex items-center justify-center ${sleepTimerTarget ? 'bg-white/10' : ''}`}
              >
                {sleepTimerTarget ? (
                  <div className="flex items-center space-x-1.5 px-1">
                    <Clock size={16} className="text-orange-400 animate-pulse" />
                    <span className="text-xs font-bold text-orange-400 w-8 text-left">{formatSleepTimer(sleepTimerRemaining)}</span>
                  </div>
                ) : (
                  <MoreVertical size={32} />
                )}
              </button>
            </div>
          </div>

          {/* Cover Art */}
          <div className="flex-1 min-h-0 flex items-center justify-center mb-8 px-2 md:mb-12">
            <img 
              src={coverUrl} 
              alt={currentSong.title}
              className="h-full max-w-full aspect-square object-cover rounded-3xl shadow-2xl shadow-black/50"
            />
          </div>

          {/* Info & Controls */}
          <div className="w-full max-w-sm mx-auto flex-shrink-0">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-white truncate">{currentSong.title}</h2>
              <div className="text-lg text-gray-300 truncate mt-1">
                {currentSong.artist && currentSong.artist.split(/([/,;&])/).map((part, index) => {
                  if (part.match(/[/,;&]/)) {
                    return <span key={index} className="mx-1 text-gray-500">{part}</span>;
                  }
                  const name = part.trim();
                  if (!name) return null;
                  
                  return (
                    <span 
                      key={index} 
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (index === 0 && currentSong.artistId) {
                          navigate(`/artist/${currentSong.artistId}`);
                        } else {
                          navigate(`/artist/name/${encodeURIComponent(name)}`);
                        }
                      }}
                    >
                      {name}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-6 group">
              <input 
                type="range" 
                min="0" 
                max={duration || 100} 
                value={currentTime} 
                onChange={(e) => seek(Number(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer overflow-hidden
                           [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-0
                           [&::-webkit-slider-thumb]:shadow-[-1000px_0_0_1000px_white]"
              />
              <div className="flex justify-between text-xs text-gray-300 mt-2 font-medium">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Main Controls */}
            <div className="flex items-center justify-between mb-8">
              <button onClick={toggleShuffle} className={`p-2 ${isShuffled ? 'text-blue-400' : 'text-gray-300'}`}>
                <Shuffle size={24} />
              </button>
              <button onClick={handlePrev} className="p-2 text-white">
                <SkipBack size={36} />
              </button>
              <button onClick={togglePlayPause} className="p-4 bg-white text-black rounded-full">
                {isPlaying ? <Pause size={36} /> : <Play size={36} className="ml-1" />}
              </button>
              <button onClick={handleNext} className="p-2 text-white">
                <SkipForward size={36} />
              </button>
              <button onClick={toggleRepeat} className={`p-2 ${repeatMode !== 'none' ? 'text-blue-400' : 'text-gray-300'}`}>
                <Repeat size={24} />
                {repeatMode === 'one' && <span className="absolute text-[10px] ml-[-12px] mt-[10px] font-bold">1</span>}
              </button>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between px-2">
              <button onClick={handleLyricsClick} className={`p-3 rounded-xl text-white flex items-center justify-center flex-1 mr-2 bg-white/5 ${rightPane === 'lyrics' ? 'md:bg-white/20 md:shadow-inner' : ''}`}>
                <Mic2 size={24} />
              </button>
              <button onClick={handleQueueClick} className={`p-3 rounded-xl text-white flex items-center justify-center flex-1 ml-2 bg-white/5 ${rightPane === 'queue' ? 'md:bg-white/20 md:shadow-inner' : ''}`}>
                <ListMusic size={24} />
              </button>
            </div>

          </div>
        </div>

        {/* Right Side (Lyrics & Queue) - Only visible on desktop (md+) */}
        <div className="hidden md:flex flex-col flex-1 h-full relative">
          <div className="absolute inset-0 bg-black/20 rounded-3xl backdrop-blur-md border border-white/10 overflow-hidden shadow-2xl">
            {rightPane === 'lyrics' ? <Lyrics isEmbedded={true} /> : <Queue isEmbedded={true} />}
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default FullPlayer;
