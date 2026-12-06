import React, { useEffect, useState } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import { MoreVertical } from 'lucide-react';
import GlassCard from '../../components/GlassCard/GlassCard';

const HorizontalList = ({ title, items, type }) => {
  const { subsonic } = useAuth();
  const { playList } = usePlayer();
  const { openOptions } = useSongOptions();
  const navigate = useDelayedNavigate();

  if (!items || items.length === 0) return null;

  const handlePlay = (item) => {
    if (type === 'song') {
      playList([item]); 
    } else if (type === 'playlist') {
      navigate(`/playlist/${item.id}`);
    } else if (type === 'album') {
      navigate(`/album/${item.id}`);
    } else if (type === 'artist') {
      navigate(`/artist/${item.id}`);
    }
  };

  // Chunk items into groups of 4 to form columns
  const chunks = [];
  for (let i = 0; i < items.length; i += 4) {
    chunks.push(items.slice(i, i + 4));
  }

  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold mb-4 ml-4">{title}</h2>
      <div className="flex overflow-x-auto pb-4 snap-x snap-mandatory hide-scrollbar pl-2 pr-4">
        {chunks.map((chunk, chunkIdx) => (
          <div key={chunkIdx} className="w-[85vw] sm:w-[400px] flex-shrink-0 snap-start flex flex-col space-y-3 px-2">
            {chunk.map((item, idx) => {
              const coverId = item.coverArt || (item.albumId ? item.coverArt : null);
              const coverUrl = subsonic?.getCoverArtUrl(coverId, 150);
              return (
                <div 
                  key={item.id + '-' + idx} 
                  className="flex items-center space-x-4 p-3 rounded-xl border border-white/5 bg-white/5 backdrop-blur-xl cursor-pointer"
                  onClick={() => handlePlay(item)}
                >
                  <img 
                    src={coverUrl || 'https://via.placeholder.com/150?text=No+Cover'} 
                    alt={item.name || item.title} 
                    className="w-14 h-14 object-cover rounded-lg shadow-sm"
                  />
                  <div className="flex-1 overflow-hidden">
                    <h3 className="font-semibold text-[15px] truncate text-gray-900 dark:text-gray-100">
                      {item.title || item.name}
                    </h3>
                    {(item.artist || type === 'playlist') && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {item.artist || `${item.songCount} songs`}
                      </p>
                    )}
                  </div>
                  {type === 'song' && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); openOptions(item); }}
                      className="p-2 ml-1 text-gray-400 rounded-full"
                    >
                      <MoreVertical size={20} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

const CategoryPills = () => {
  const categories = ['Podcasts', 'Relax', 'Workout', 'Energize', 'Romance', 'Commute', 'Feel good', 'Party', 'Sad', 'Focus', 'Sleep'];
  return (
    <div className="flex overflow-x-auto hide-scrollbar space-x-3 px-4 mb-8">
      {categories.map(cat => (
        <button key={cat} className="whitespace-nowrap px-4 py-2 rounded-lg border border-white/10 bg-white/5 backdrop-blur-md text-sm font-medium">
          {cat}
        </button>
      ))}
    </div>
  );
};

const Home = () => {
  const { subsonic } = useAuth();
  const [data, setData] = useState({
    songsForToday: [],
    recentlyPlayed: [],
    mostPlayedAlbums: [],
    mostPlayedSongs: [],
    playlists: [],
    tryThese: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      const safeFetch = (promise) => promise.catch(err => {
        console.warn('Endpoint failed, returning empty array:', err);
        return [];
      });

      const [random1, recentAlbums, frequentAlbums, topSongs, playlists, random2] = await Promise.all([
        safeFetch(subsonic.getRandomSongs(12)),
        safeFetch(subsonic.getAlbumList('recent', 12)),
        safeFetch(subsonic.getAlbumList('frequent', 12)),
        safeFetch(subsonic.getTopSongs(12)),
        safeFetch(subsonic.getPlaylists()),
        safeFetch(subsonic.getRandomSongs(12))
      ]);

      setData({
        songsForToday: random1,
        recentlyPlayed: recentAlbums,
        mostPlayedAlbums: frequentAlbums,
        mostPlayedSongs: topSongs,
        playlists: playlists.slice(0, 12),
        tryThese: random2
      });
    };
    
    if (subsonic) fetchData();
  }, [subsonic]);

  return (
    <div className="pb-10 pt-4">
      <HorizontalList title="Songs For Today" items={data.songsForToday} type="song" />
      <HorizontalList title="Recently Played" items={data.recentlyPlayed} type="album" />
      <HorizontalList title="Most Played Albums" items={data.mostPlayedAlbums} type="album" />
      <HorizontalList title="Most Played Songs" items={data.mostPlayedSongs} type="song" />
      <HorizontalList title="Your Playlists" items={data.playlists} type="playlist" />
      <HorizontalList title="Try These" items={data.tryThese} type="song" />
    </div>
  );
};

export default Home;
