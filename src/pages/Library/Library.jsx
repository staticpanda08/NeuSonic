import React, { useEffect, useState } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { useAuth } from '../../contexts/AuthContext';
import GlassCard from '../../components/GlassCard/GlassCard';
import { Music, Plus, X } from 'lucide-react';

const Library = () => {
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();
  const [data, setData] = useState({
    playlists: [],
    artists: [],
    albums: []
  });
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [playlists, starred] = await Promise.all([
          subsonic.getPlaylists(),
          subsonic.getStarred()
        ]);
        setData({ 
          playlists, 
          artists: starred.artist || [], 
          albums: starred.album || [] 
        });
      } catch (e) {
        console.error(e);
      }
    };
    if (subsonic) fetchData();
  }, [subsonic]);

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    try {
      await subsonic.createPlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
      setIsCreating(false);
      const playlists = await subsonic.getPlaylists();
      setData(prev => ({ ...prev, playlists }));
    } catch (err) {
      console.error('Failed to create playlist', err);
    }
  };

  return (
    <div className="pb-10 space-y-8">
      <section>
        <h2 className="text-2xl font-bold mb-4 ml-2">All Songs</h2>
        <GlassCard 
          className="flex items-center space-x-4 p-3 cursor-pointer"
          onClick={() => navigate(`/all-songs`)}
        >
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center">
            <Music size={24} className="text-white drop-shadow-md" />
          </div>
          <div>
            <h4 className="font-semibold">All Songs</h4>
            <p className="text-sm text-gray-500">View entire library</p>
          </div>
        </GlassCard>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4 ml-2 mr-2">
          <h2 className="text-2xl font-bold">Playlists</h2>
          <button 
            onClick={() => setIsCreating(!isCreating)}
            className="p-2 text-white/70"
          >
            {isCreating ? <X size={24} /> : <Plus size={24} />}
          </button>
        </div>
        
        {isCreating && (
          <form onSubmit={handleCreatePlaylist} className="mb-4 flex space-x-2">
            <input 
              type="text" 
              placeholder="Playlist name..." 
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              className="flex-1 bg-white/10 dark:bg-black/30 border border-white/20 dark:border-gray-800 rounded-xl py-3 px-4 text-sm text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              autoFocus
            />
            <button type="submit" className="px-6 bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30">
              Create
            </button>
          </form>
        )}

        <div className="space-y-2">
          {data.playlists.map(p => (
            <GlassCard 
              key={p.id} 
              className="flex items-center space-x-4 p-3 cursor-pointer"
              onClick={() => navigate(`/playlist/${p.id}`)}
            >
               <img src={subsonic?.getCoverArtUrl(p.coverArt, 100) || 'https://via.placeholder.com/100?text=P'} alt="" className="w-12 h-12 rounded-lg object-cover" />
               <div>
                  <h4 className="font-semibold">{p.name}</h4>
                  <p className="text-sm text-gray-500">{p.songCount} songs</p>
               </div>
            </GlassCard>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-4 ml-2">Starred Artists</h2>
        {data.artists.length === 0 ? (
          <p className="text-gray-500 ml-2">No starred artists yet.</p>
        ) : (
        <div className="space-y-2">
          {data.artists.map(a => (
            <GlassCard 
              key={a.id} 
              className="flex items-center space-x-4 p-3 cursor-pointer"
              onClick={() => navigate(`/artist/${a.id}`)}
            >
               <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold">
                 {a.name.charAt(0)}
               </div>
               <h4 className="font-semibold">{a.name}</h4>
            </GlassCard>
          ))}
        </div>
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-4 ml-2">Starred Albums</h2>
        {data.albums.length === 0 ? (
          <p className="text-gray-500 ml-2">No starred albums yet.</p>
        ) : (
        <div className="space-y-2">
          {data.albums.map(al => (
            <GlassCard 
              key={al.id} 
              className="flex items-center space-x-4 p-3 cursor-pointer"
              onClick={() => navigate(`/album/${al.id}`)}
            >
               <img src={subsonic?.getCoverArtUrl(al.coverArt, 100)} alt="" className="w-12 h-12 rounded-lg object-cover" />
               <div>
                  <h4 className="font-semibold">{al.title}</h4>
                  <p className="text-sm text-gray-500">{al.artist}</p>
               </div>
            </GlassCard>
          ))}
        </div>
        )}
      </section>
    </div>
  );
};

export default Library;
