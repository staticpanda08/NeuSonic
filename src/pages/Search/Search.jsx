import React, { useState, useEffect } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { Search as SearchIcon, MoreVertical } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const Search = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const { subsonic } = useAuth();
  const { playList } = usePlayer();
  const { openOptions } = useSongOptions();
  const navigate = useDelayedNavigate();

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length > 2) {
        try {
          const res = await subsonic.search(query);
          
          if (res && res.song) {
            const q = query.toLowerCase();
            const seen = new Set();
            
            // Filter and deduplicate
            res.song = res.song.filter(song => {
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
            res.song.sort((a, b) => {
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
          
          setResults(res);
        } catch (e) {
          console.error(e);
        }
      } else {
        setResults(null);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query, subsonic]);

  const handlePlaySong = (song) => {
    playList([song]);
  };

  return (
    <div className="pb-10">
      <div className="sticky top-20 z-20 mb-6">
        <div className="relative">
          <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
          <input 
            type="text" 
            placeholder="Search songs, albums, artists..." 
            className="w-full py-4 pl-12 pr-4 bg-white/60 dark:bg-black/60 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-lg rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {results ? (
        <div className="space-y-6">
          {results.song && (
            <div>
              <h3 className="text-xl font-bold mb-3 ml-2 text-white">Songs</h3>
              <div className="space-y-2">
                {results.song.map(song => (
                  <GlassCard key={song.id} className="flex items-center p-3 cursor-pointer" onClick={() => handlePlaySong(song)}>
                    <img src={subsonic?.getCoverArtUrl(song.coverArt, 100)} alt="" className="w-12 h-12 rounded-lg object-cover mr-4" />
                    <div className="flex-1 overflow-hidden">
                      <h4 className="font-semibold text-white truncate">{song.title}</h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{song.artist}</p>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); openOptions(song); }}
                      className="p-2 ml-2 text-gray-400 rounded-full"
                    >
                      <MoreVertical size={20} />
                    </button>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}
          {results.artist && (
            <div>
              <h3 className="text-xl font-bold mb-3 ml-2 text-white">Artists</h3>
              <div className="space-y-2">
                {results.artist.map(artist => (
                  <GlassCard 
                    key={artist.id} 
                    className="flex items-center space-x-4 p-3 cursor-pointer"
                    onClick={() => navigate(`/artist/${artist.id}`)}
                  >
                    <img 
                      src={subsonic?.getCoverArtUrl(artist.id, 100)} 
                      alt="" 
                      className="w-12 h-12 rounded-full object-cover bg-gray-800" 
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div style={{ display: 'none' }} className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 items-center justify-center text-white font-bold">
                      {artist.name.charAt(0)}
                    </div>
                    <h4 className="font-semibold text-white">{artist.name}</h4>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}
          {results.album && (
            <div>
              <h3 className="text-xl font-bold mb-3 ml-2 text-white">Albums</h3>
              <div className="grid grid-cols-2 gap-4">
                {results.album.map(album => (
                  <GlassCard 
                    key={album.id} 
                    className="flex flex-col items-center p-4 cursor-pointer"
                    onClick={() => navigate(`/album/${album.id}`)}
                  >
                    <img src={subsonic?.getCoverArtUrl(album.coverArt, 200)} alt="" className="w-24 h-24 rounded-lg object-cover mb-2" />
                    <h4 className="font-semibold text-center text-sm truncate w-full">{album.title}</h4>
                    <p className="text-xs text-gray-500 text-center truncate w-full">{album.artist}</p>
                  </GlassCard>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-12 text-center text-gray-500">
          Search for your favorite music
        </div>
      )}
    </div>
  );
};

export default Search;
