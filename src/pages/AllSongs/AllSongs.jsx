import React, { useEffect, useState, useRef } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, Play, Shuffle, MoreVertical, Search, Music } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const AllSongs = () => {
  const navigate = useDelayedNavigate();
  const { subsonic } = useAuth();
  const { playList } = usePlayer();
  const { openOptions } = useSongOptions();
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const scrollRef = useRef(null);

  useEffect(() => {
    if (subsonic) {
      subsonic.getAllSongs(2000).then((res) => {
        setSongs(res);
        setLoading(false);
      }).catch((e) => {
        console.error(e);
        setLoading(false);
      });
    }
  }, [subsonic]);

  const handleDrag = (e) => {
    if (!scrollRef.current) return;
    
    if (e.cancelable && e.type !== 'touchmove' && e.type !== 'touchstart') {
      e.preventDefault();
    }
    
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = scrollRef.current.getBoundingClientRect();
    
    let percentage = (clientY - rect.top) / rect.height;
    percentage = Math.max(0, Math.min(1, percentage));
    
    const mainScrollContainer = document.getElementById('main-scroll-container');
    if (mainScrollContainer && window.innerWidth >= 768) {
      const maxScroll = mainScrollContainer.scrollHeight - mainScrollContainer.clientHeight;
      mainScrollContainer.scrollTo({
        top: percentage * maxScroll,
        behavior: 'auto'
      });
    } else {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({
        top: percentage * maxScroll,
        behavior: 'auto'
      });
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-400 font-medium">Loading all songs...</div>;

  let filteredSongs = [...songs];
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    const seen = new Set();
    
    filteredSongs = filteredSongs.filter(song => {
      const matches = song.title?.toLowerCase().includes(q) || 
                      song.artist?.toLowerCase().includes(q) || 
                      song.album?.toLowerCase().includes(q);
      if (!matches) return false;
      
      const dedupKey = `${song.title?.toLowerCase().trim()}-${song.artist?.toLowerCase().trim()}`;
      if (seen.has(dedupKey)) return false;
      seen.add(dedupKey);
      return true;
    });

    filteredSongs.sort((a, b) => {
      const aTitleMatch = a.title?.toLowerCase().includes(q) ? 1 : 0;
      const bTitleMatch = b.title?.toLowerCase().includes(q) ? 1 : 0;
      if (aTitleMatch !== bTitleMatch) return bTitleMatch - aTitleMatch;

      const aArtistMatch = a.artist?.toLowerCase().includes(q) ? 1 : 0;
      const bArtistMatch = b.artist?.toLowerCase().includes(q) ? 1 : 0;
      if (aArtistMatch !== bArtistMatch) return bArtistMatch - aArtistMatch;

      const aAlbumMatch = a.album?.toLowerCase().includes(q) ? 1 : 0;
      const bAlbumMatch = b.album?.toLowerCase().includes(q) ? 1 : 0;
      if (aAlbumMatch !== bAlbumMatch) return bAlbumMatch - aAlbumMatch;

      return 0;
    });
  }

  const handlePlayAll = () => {
    if (filteredSongs.length > 0) playList(filteredSongs, 0);
  };

  const handleShufflePlay = () => {
    if (filteredSongs.length > 0) {
      const shuffled = [...filteredSongs].sort(() => Math.random() - 0.5);
      playList(shuffled, 0);
    }
  };

  return (
    <div className="pb-24 pt-4 px-4 relative">
      <div 
        ref={scrollRef}
        className="fixed top-24 bottom-24 right-0 w-8 z-40 touch-none group cursor-pointer"
        onTouchMove={handleDrag}
        onTouchStart={handleDrag}
        onMouseDown={handleDrag}
        onMouseMove={(e) => { if (e.buttons === 1) handleDrag(e); }}
        title="Drag up/down to fast scroll"
      >
        <div className="absolute right-1 top-0 bottom-0 w-1 bg-white/0 group-active:bg-white/50 rounded-full" />
      </div>

      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
      </div>

      <div className="flex flex-col items-center mb-8">
        <div className="w-48 h-48 rounded-2xl shadow-xl mb-6 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center">
          <Music size={80} className="text-white drop-shadow-lg opacity-90" />
        </div>
        <h1 className="text-3xl font-bold text-center">All Songs</h1>
        <p className="text-gray-500 mt-2">{songs.length} songs</p>
        
        <div className="flex space-x-4 mt-6 w-full max-w-xs">
          <button onClick={handlePlayAll} className="flex-1 flex items-center justify-center space-x-2 py-3 bg-blue-500 text-white rounded-xl font-semibold shadow-lg shadow-blue-500/30">
            <Play size={20} fill="currentColor" />
            <span>Play</span>
          </button>
          <button onClick={handleShufflePlay} className="flex-1 flex items-center justify-center space-x-2 py-3 bg-white/20 dark:bg-white/10 text-gray-900 dark:text-white rounded-xl font-semibold">
            <Shuffle size={20} />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      <div className="px-6 mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            placeholder="Search all songs..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 dark:bg-black/30 border border-white/20 dark:border-gray-800 rounded-xl py-3 pl-10 pr-4 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
          />
        </div>
      </div>

      <div className="space-y-2 px-6">
        {filteredSongs.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No songs found.</div>
        ) : (
          filteredSongs.map((song, idx) => (
            <GlassCard 
              key={`${song.id}-${idx}`} 
              className="flex items-center space-x-4 p-3 rounded-xl border-none bg-white/40 dark:bg-black/40 cursor-pointer"
              onClick={() => playList(filteredSongs, idx)}
            >
            <img src={subsonic?.getCoverArtUrl(song.coverArt, 100)} alt="" className="w-12 h-12 rounded-lg object-cover" />
            <div className="flex-1 overflow-hidden">
              <h4 className="font-semibold truncate">{song.title}</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{song.artist}</p>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); openOptions(song); }}
              className="p-2 ml-1 text-gray-400 rounded-full"
            >
              <MoreVertical size={20} />
            </button>
          </GlassCard>
          ))
        )}
      </div>
    </div>
  );
};

export default AllSongs;
