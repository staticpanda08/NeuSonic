import React, { useState } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Minimize2, Maximize2 } from 'lucide-react';
import { usePlayer } from '../../contexts/PlayerContext';
import { useAuth } from '../../contexts/AuthContext';

const DesktopMiniPlayer = () => {
  const { 
    currentSong, isPlaying, togglePlayPause, handleNext, handlePrev, 
    currentTime, duration, seek, isShuffled, toggleShuffle, repeatMode, toggleRepeat 
  } = usePlayer();
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();

  const [isCollapsed, setIsCollapsed] = useState(false);

  if (!currentSong) return null;

  const coverUrl = subsonic?.getCoverArtUrl(currentSong.coverArt, 400);

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00';
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60).toString().padStart(2, '0');
    return `${min}:${sec}`;
  };

  // Collapsed Pill View
  if (isCollapsed) {
    return (
      <div className="hidden md:flex fixed bottom-6 right-8 z-50 items-center space-x-3 bg-black/40 backdrop-blur-3xl border border-white/10 rounded-full py-2 px-4 shadow-2xl">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-1 text-gray-400"
          title="Expand Player"
        >
          <Maximize2 size={13} />
        </button>
        <span 
          className="text-white text-xs font-semibold truncate max-w-[120px] cursor-pointer"
          onClick={() => navigate('/player')}
          title={currentSong.title}
        >
          {currentSong.title}
        </span>
        <div className="flex items-center space-x-2 border-l border-white/10 pl-3">
          <button 
            onClick={togglePlayPause} 
            className="p-1.5 bg-white text-black rounded-full"
          >
            {isPlaying ? <Pause size={10} /> : <Play size={10} className="ml-0.5" />}
          </button>
          <button 
            onClick={handleNext} 
            className="p-1 text-white"
          >
            <SkipForward size={13} />
          </button>
        </div>
      </div>
    );
  }

  // Expanded View (Slightly smaller: w-60 instead of w-72)
  return (
    <div className="hidden md:flex fixed bottom-6 right-8 w-60 z-50 flex-col bg-transparent border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
      {/* Cover Art - click to open full player */}
      <div 
        className="relative w-full aspect-square cursor-pointer overflow-hidden"
        onClick={() => navigate('/player')}
      >
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setIsCollapsed(true);
          }}
          className="absolute top-3 right-3 bg-black/60 backdrop-blur-md text-white p-1.5 rounded-full z-10 shadow-md"
          title="Collapse Player"
        >
          <Minimize2 size={13} />
        </button>
        <img 
          src={coverUrl} 
          alt={currentSong.title}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="p-3.5 flex flex-col bg-black/40 backdrop-blur-3xl">
        {/* Info */}
        <div className="mb-2.5 text-center">
          <h3 className="font-bold text-white truncate text-sm">{currentSong.title}</h3>
          <p className="text-[10px] text-gray-400 truncate mt-0.5">{currentSong.artist}</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-2.5">
          <div 
            className="w-full h-1 bg-white/10 rounded-full relative cursor-pointer"
            data-no-ripple
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const percent = (e.clientX - rect.left) / rect.width;
              seek(percent * duration);
            }}
          >
            <div 
              className="absolute top-0 left-0 h-full bg-white rounded-full"
              style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] text-gray-500 mt-1 font-medium px-0.5">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between px-1">
          <button onClick={toggleShuffle} className={`p-1 ${isShuffled ? 'text-blue-400' : 'text-gray-400'}`}>
            <Shuffle size={14} />
          </button>
          
          <div className="flex items-center space-x-1.5">
            <button onClick={handlePrev} className="p-1 text-white">
              <SkipBack size={16} />
            </button>
            <button 
              onClick={togglePlayPause} 
              className="p-2 bg-white text-black rounded-full"
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
            </button>
            <button onClick={handleNext} className="p-1 text-white">
              <SkipForward size={16} />
            </button>
          </div>

          <button onClick={toggleRepeat} className={`p-1 relative ${repeatMode !== 'none' ? 'text-blue-400' : 'text-gray-400'}`}>
            <Repeat size={14} />
            {repeatMode === 'one' && <span className="absolute top-0 right-0 text-[6px] font-bold bg-gray-900 rounded-full w-2.5 h-2.5 flex items-center justify-center">1</span>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DesktopMiniPlayer;
