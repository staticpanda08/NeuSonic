import React, { useEffect, useState } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const History = () => {
  const navigate = useDelayedNavigate();
  const { subsonic } = useAuth();
  const { playList } = usePlayer();
  const [historyGroups, setHistoryGroups] = useState([]);

  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem('neusonic_history') || '[]');
      
      // Group by date (e.g. "Today", "Yesterday", "May 22, 2026")
      const groups = {};
      
      history.forEach(entry => {
        const date = new Date(entry.playedAt);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        let dateString;
        if (date.toDateString() === today.toDateString()) {
          dateString = 'Today';
        } else if (date.toDateString() === yesterday.toDateString()) {
          dateString = 'Yesterday';
        } else {
          dateString = date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
        }

        if (!groups[dateString]) {
          groups[dateString] = [];
        }
        groups[dateString].push(entry);
      });

      // Convert to array
      const sortedGroups = Object.keys(groups).map(date => ({
        date,
        items: groups[date]
      }));

      setHistoryGroups(sortedGroups);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handlePlay = (song) => {
    playList([song], 0);
  };

  return (
    <div className="pb-24 pt-4 px-4 min-h-screen">
      <div className="flex items-center mb-6 sticky top-0 pt-4 pb-2 z-10">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
        <h1 className="text-3xl font-bold">Listening History</h1>
      </div>

      {historyGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center mt-32 text-gray-400">
          <p className="text-xl font-medium mb-2">No history yet</p>
          <p className="text-sm">Songs you play will appear here.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {historyGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-3">
              <h2 className="text-xl font-bold text-gray-200 ml-2 border-b border-white/10 pb-2">{group.date}</h2>
              <div className="space-y-2">
                {group.items.map((entry, idx) => {
                  const song = entry.song;
                  const timeStr = new Date(entry.playedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <GlassCard 
                      key={`${song.id}-${entry.playedAt}-${idx}`} 
                      className="flex items-center space-x-4 p-3 rounded-xl border-none bg-white/5 cursor-pointer"
                      onClick={() => handlePlay(song)}
                    >
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                        <img 
                          src={subsonic?.getCoverArtUrl(song.coverArt, 100) || 'https://via.placeholder.com/100'} 
                          alt="" 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                      
                      <div className="flex-1 overflow-hidden">
                        <h4 className="font-semibold truncate text-[15px]">{song.title}</h4>
                        <p className="text-sm text-gray-400 truncate">{song.artist}</p>
                      </div>
                      
                      <div className="text-xs text-gray-500 font-medium">
                        {timeStr}
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
