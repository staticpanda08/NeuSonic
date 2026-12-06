import React, { useEffect, useState, useRef } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronDown } from 'lucide-react';
import { usePlayer } from '../../contexts/PlayerContext';
import { useAuth } from '../../contexts/AuthContext';

const Lyrics = ({ isEmbedded = false }) => {
  const { currentSong, currentTime, seek, lyricsData, isLyricsLoading: loading } = usePlayer();
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();
  
  const containerRef = useRef(null);
  const [isAutoScrollPaused, setIsAutoScrollPaused] = useState(false);
  const scrollTimeoutRef = useRef(null);

  const coverUrl = subsonic?.getCoverArtUrl(currentSong?.coverArt, 600);

  let activeIndex = -1;
  if (lyricsData.synced.length > 0) {
    for (let i = 0; i < lyricsData.synced.length; i++) {
      if (currentTime >= lyricsData.synced[i].time - 0.3) {
        activeIndex = i;
      } else {
        break;
      }
    }
  }

  // Smooth native scrolling logic
  useEffect(() => {
    if (activeIndex !== -1 && containerRef.current && !isAutoScrollPaused) {
      const activeEl = containerRef.current.querySelector(`[data-index="${activeIndex}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeIndex, isAutoScrollPaused]);

  const handleUserInteraction = () => {
    setIsAutoScrollPaused(true);
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      setIsAutoScrollPaused(false);
      // Immediately scroll back to active when resumed
      if (containerRef.current) {
        const activeEl = containerRef.current.querySelector(`[data-index="${activeIndex}"]`);
        if (activeEl) {
          activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }, 4000);
  };

  const handleLineClick = (time) => {
    seek(time);
    handleUserInteraction(); 
  };

  return (
    <div 
      className={isEmbedded ? "flex flex-col h-full overflow-hidden relative" : "fixed inset-0 z-50 flex flex-col bg-cover bg-center overflow-hidden h-[100dvh]"}
      style={isEmbedded ? {} : { backgroundImage: `url(${coverUrl})` }}
    >
      {!isEmbedded && <div className="fixed inset-0 bg-black/70 backdrop-blur-3xl pointer-events-none"></div>}

      <div className={`relative z-10 flex flex-col flex-1 min-h-0 ${isEmbedded ? 'p-0 md:p-6' : 'p-0'} text-white pointer-events-auto`}>
        {!isEmbedded && (
          <div className="absolute top-0 left-0 right-0 flex items-center justify-between pt-6 pb-4 px-6 z-20 shrink-0 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-auto">
            <button onClick={() => navigate(-1)} className="p-2 shrink-0 rounded-full">
              <ChevronDown size={28} />
            </button>
            <div className="text-center flex-1 min-w-0 px-2">
              <h2 className="text-lg font-bold truncate drop-shadow-md">{currentSong?.title}</h2>
              <p className="text-sm text-gray-300 truncate">{currentSong?.artist}</p>
            </div>
            <div className="w-11 shrink-0"></div>
          </div>
        )}

        <div className={`flex-1 min-h-0 w-full relative ${isEmbedded ? 'pt-8' : ''}`}>
          {loading ? (
            <div className="text-center text-gray-400 mt-32">Loading lyrics...</div>
          ) : lyricsData.synced.length > 0 ? (
            <div 
              ref={containerRef}
              className="w-full h-full overflow-y-auto no-scrollbar pb-[50vh] pt-[20vh]"
              onWheel={handleUserInteraction}
              onTouchMove={handleUserInteraction}
            >
              <div className="space-y-6 px-6">
                {lyricsData.synced.map((line, idx) => {
                  const isActive = idx === activeIndex;
                  const isPassed = idx < activeIndex;

                  return (
                    <p 
                      key={idx} 
                      data-index={idx}
                      onClick={() => handleLineClick(line.time)}
                      className={`text-3xl md:text-4xl font-extrabold transition-all duration-[800ms] origin-left cursor-pointer ${
                        isActive ? 'scale-105 text-white drop-shadow-lg' : 
                        isPassed ? 'scale-100 text-white/50 blur-[1px]' : 'scale-100 text-white/30 blur-[1px]'
                      }`}
                    >
                      {line.text || '♪'}
                    </p>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap text-lg md:text-xl font-medium leading-relaxed text-gray-200 px-6 pt-[15vh] overflow-y-auto h-full pb-32">
              {lyricsData.plain}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Lyrics;
