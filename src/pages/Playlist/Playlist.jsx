import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, Play, Shuffle, MoreVertical, Search, Edit3, Trash2, ListPlus, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const Playlist = () => {
  const { id } = useParams();
  const navigate = useDelayedNavigate();
  const { subsonic } = useAuth();
  const { playList } = usePlayer();
  const { openOptions } = useSongOptions();
  const [playlist, setPlaylist] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [coverTimestamp, setCoverTimestamp] = useState(Date.now());
  
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      await subsonic.uploadPlaylistCover(id, file);
      setCoverTimestamp(Date.now());
      setShowMenu(false);
    } catch (err) {
      console.error('Failed to update cover art', err);
      alert('Failed to update cover art. Note: This feature only works on Navidrome servers.');
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this playlist?')) {
      try {
        await subsonic.deletePlaylist(id);
        navigate('/library', { replace: true });
      } catch (err) {
        console.error('Failed to delete playlist', err);
      }
    }
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await subsonic.updatePlaylistName(id, newName.trim());
      setPlaylist({ ...playlist, name: newName.trim() });
      setIsEditingName(false);
    } catch (err) {
      console.error('Failed to rename playlist', err);
    }
  };

  useEffect(() => {
    if (subsonic && id) {
      subsonic.getPlaylist(id).then(setPlaylist).catch(console.error);
    }
  }, [subsonic, id]);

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

  if (!playlist) return <div className="p-8 text-center">Loading...</div>;

  const songs = playlist.entry || [];
  
  let filteredSongs = [...songs];
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    const seen = new Set();
    
    // Filter and deduplicate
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

    // Sort by priority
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
  
  const coverUrl = playlist.coverArt ? `${subsonic?.getCoverArtUrl(playlist.coverArt, 300)}&_t=${coverTimestamp}` : '';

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
      {/* Fast Scrollbar (Slim visible line on the right) */}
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

      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2 rounded-full">
            <MoreVertical size={28} />
          </button>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleCoverUpload} 
            accept="image/*" 
            className="hidden" 
          />
          
          {showMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)}></div>
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-black/80 backdrop-blur-3xl border border-white/10 shadow-2xl z-50 overflow-hidden text-white">
                <button 
                  onClick={() => { setIsEditingName(true); setShowMenu(false); setNewName(playlist.name); }}
                  className="w-full flex items-center space-x-3 p-4"
                >
                  <Edit3 size={18} className="text-blue-400" />
                  <span className="font-medium">Change Name</span>
                </button>
                <button 
                  onClick={() => { setShowMenu(false); fileInputRef.current?.click(); }}
                  className="w-full flex items-center space-x-3 p-4"
                >
                  <ImageIcon size={18} className="text-purple-400" />
                  <span className="font-medium">Change Cover</span>
                </button>
                <button 
                  onClick={() => { 
                    setShowMenu(false); 
                    // Add all to queue logic: we just map and use addToQueue for each?
                    // The player context currently has `addToQueue` which takes a single song, 
                    // and `playNext` which takes a single song.
                    // It would be complex to add multiple without a context method, 
                    // so let's stick to the essentials for now.
                    alert("This feature will be added in a future update!");
                  }}
                  className="w-full flex items-center space-x-3 p-4"
                  title="Coming Soon"
                >
                  <ListPlus size={18} className="text-green-400" />
                  <span className="font-medium">Add to Queue</span>
                </button>
                <button 
                  onClick={() => { setShowMenu(false); handleDelete(); }}
                  className="w-full flex items-center space-x-3 p-4 text-red-400"
                >
                  <Trash2 size={18} />
                  <span className="font-medium">Delete Playlist</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center mb-8">
        <img 
          src={coverUrl || 'https://via.placeholder.com/300?text=Playlist'} 
          alt={playlist.name} 
          className="w-48 h-48 object-cover rounded-2xl shadow-xl mb-6"
        />
        
        {isEditingName ? (
          <form onSubmit={handleRename} className="flex space-x-2 w-full max-w-sm mb-2 px-4">
            <input 
              type="text" 
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 bg-white/10 dark:bg-black/30 border border-white/20 dark:border-gray-800 rounded-xl py-2 px-4 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
            />
            <button type="submit" className="px-4 bg-blue-500 text-white font-bold rounded-xl">
              Save
            </button>
            <button type="button" onClick={() => setIsEditingName(false)} className="px-4 bg-gray-500 text-white font-bold rounded-xl">
              Cancel
            </button>
          </form>
        ) : (
          <h1 className="text-3xl font-bold text-center px-4">{playlist.name}</h1>
        )}
        
        <p className="text-gray-500 mt-2">{playlist.songCount} songs • {Math.floor(playlist.duration / 60)} minutes</p>
        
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

      {/* Local Search Bar */}
      <div className="px-6 mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            <Search size={18} />
          </div>
          <input 
            type="text" 
            placeholder="Find in playlist..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 dark:bg-black/30 border border-white/20 dark:border-gray-800 rounded-xl py-3 pl-10 pr-4 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
          />
        </div>
      </div>

      {/* Symmetrical padding so the cards are centered but don't hide behind the fast scroll area */}
      <div className="space-y-2 px-6">
        {filteredSongs.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No songs found matching "{searchQuery}"</div>
        ) : (
          filteredSongs.map((song, idx) => (
            <GlassCard 
              key={`${song.id}-${idx}`} 
              className="flex items-center space-x-4 p-3 rounded-xl border-none bg-white/40 dark:bg-black/40 cursor-pointer"
              onClick={() => playList(songs, songs.indexOf(song))}
            >
            <img src={subsonic?.getCoverArtUrl(song.coverArt, 100)} alt="" className="w-12 h-12 rounded-lg object-cover" />
            <div className="flex-1 overflow-hidden">
              <h4 className="font-semibold truncate">{song.title}</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{song.artist}</p>
            </div>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                openOptions({ 
                  ...song, 
                  playlistId: id, 
                  songIndex: songs.indexOf(song), 
                  refreshPlaylist: () => subsonic.getPlaylist(id).then(setPlaylist).catch(console.error) 
                }); 
              }}
              className="p-2 ml-1 text-gray-400 rounded-full"
            >
              <MoreVertical size={20} />
            </button>
          </GlassCard>
          ))
        )}
      </div>
      
      {/* Total Songs Indicator at Bottom */}
      <div className="text-center text-gray-500 text-sm font-medium mt-8 mb-4">
        {playlist.songCount} {playlist.songCount === 1 ? 'song' : 'songs'} in this playlist
      </div>
    </div>
  );
};

export default Playlist;
