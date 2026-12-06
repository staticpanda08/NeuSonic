import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, Play, Shuffle, MoreVertical, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const Album = () => {
  const { id } = useParams();
  const navigate = useDelayedNavigate();
  const { subsonic } = useAuth();
  const { playList } = usePlayer();
  const { openOptions } = useSongOptions();
  const [album, setAlbum] = useState(null);
  const [isStarred, setIsStarred] = useState(false);

  useEffect(() => {
    if (subsonic && id) {
      subsonic.getAlbum(id).then(data => {
        setAlbum(data);
        setIsStarred(!!data.starred);
      }).catch(console.error);
    }
  }, [subsonic, id]);

  if (!album) return <div className="p-8 text-center">Loading...</div>;

  const songs = album.song || [];
  const coverUrl = subsonic?.getCoverArtUrl(album.coverArt, 300);

  const handlePlayAll = () => {
    if (songs.length > 0) playList(songs, 0);
  };

  const handleShufflePlay = () => {
    if (songs.length > 0) {
      const shuffled = [...songs].sort(() => Math.random() - 0.5);
      playList(shuffled, 0);
    }
  };

  return (
    <div className="pb-24 pt-4 px-4">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
      </div>

      <div className="flex flex-col items-center mb-8">
        <img 
          src={coverUrl || 'https://via.placeholder.com/300?text=Album'} 
          alt={album.name} 
          className="w-48 h-48 object-cover rounded-2xl shadow-xl mb-6"
        />
        <h1 className="text-2xl font-bold text-center">{album.name || album.title}</h1>
        <p className="text-xl text-blue-500 mt-1 cursor-pointer" onClick={() => navigate(`/artist/${album.artistId}`)}>{album.artist}</p>
        <p className="text-gray-500 mt-2 text-sm">{album.year} • {album.songCount} songs</p>
        
        <div className="flex space-x-4 mt-6 w-full max-w-xs">
          <button onClick={handlePlayAll} className="flex-1 flex items-center justify-center space-x-2 py-3 bg-blue-500 text-white rounded-xl font-semibold shadow-lg shadow-blue-500/30">
            <Play size={20} fill="currentColor" />
            <span>Play</span>
          </button>
          <button onClick={handleShufflePlay} className="flex-1 flex items-center justify-center space-x-2 py-3 bg-white/20 dark:bg-white/10 text-gray-900 dark:text-white rounded-xl font-semibold">
            <Shuffle size={20} />
            <span>Shuffle</span>
          </button>
          <button 
            onClick={async () => {
              if (!subsonic) return;
              try {
                if (isStarred) {
                  await subsonic.unstar(id, true, false);
                  setIsStarred(false);
                } else {
                  await subsonic.star(id, true, false);
                  setIsStarred(true);
                }
              } catch (e) { console.error(e); }
            }}
            className={`w-12 h-12 shrink-0 flex items-center justify-center rounded-xl ${isStarred ? 'bg-blue-500/20 text-blue-400' : 'bg-white/20 dark:bg-white/10 text-gray-900 dark:text-white'}`}
          >
            <Star size={20} fill={isStarred ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {songs.map((song, idx) => (
          <GlassCard 
            key={song.id} 
            className="flex items-center space-x-4 p-3 rounded-xl border-none bg-white/40 dark:bg-black/40 cursor-pointer"
            onClick={() => playList(songs, idx)}
          >
            <div className="text-gray-500 font-medium w-6 text-center">{song.track || idx + 1}</div>
            <div className="flex-1 overflow-hidden">
              <h4 className="font-semibold truncate">{song.title}</h4>
            </div>
            <div className="text-xs text-gray-400 flex items-center">
              <span>{Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}</span>
              <button 
                onClick={(e) => { e.stopPropagation(); openOptions(song); }}
                className="p-1 ml-2 text-gray-400 rounded-full"
              >
                <MoreVertical size={20} />
              </button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};

export default Album;
