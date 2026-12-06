import React from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { Play, Pause, SkipForward } from 'lucide-react';
import { usePlayer } from '../../contexts/PlayerContext';
import { useAuth } from '../../contexts/AuthContext';

const MiniPlayer = ({ isVisible }) => {
  const { currentSong, isPlaying, togglePlayPause, handleNext } = usePlayer();
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();

  if (!currentSong) return null;

  const coverUrl = subsonic?.getCoverArtUrl(currentSong.coverArt, 100);

  return (
    <div className="w-full mb-2">
      <div 
        className="glass-card mx-4 px-4 py-2 flex items-center justify-between rounded-xl cursor-pointer"
        onClick={() => navigate('/player')}
      >
        <div className="flex items-center space-x-3 overflow-hidden flex-1">
          <img 
            src={coverUrl} 
            alt="Cover" 
            className="w-12 h-12 rounded-lg object-cover shadow-sm"
          />
          <div className="overflow-hidden flex-1">
            <h3 className="font-semibold text-sm truncate">{currentSong.title}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{currentSong.artist}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 ml-2">
          <button 
            onClick={(e) => { e.stopPropagation(); togglePlayPause(); }}
            className="p-2 rounded-full"
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-1" />}
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); handleNext(); }}
            className="p-2 rounded-full"
          >
            <SkipForward size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default MiniPlayer;
