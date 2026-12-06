import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, MoreVertical, Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import { useSongOptions } from '../../contexts/SongOptionsContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const Artist = () => {
  const { id, name } = useParams();
  const navigate = useDelayedNavigate();
  const { subsonic } = useAuth();
  const { playList, currentSong, isPlaying } = usePlayer();
  const { openOptions } = useSongOptions();
  const [artist, setArtist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [resolvedId, setResolvedId] = useState(id || null);
  const [isStarred, setIsStarred] = useState(false);

  useEffect(() => {
    if (subsonic) {
      setIsLoading(true);
      
      const fetchArtistData = async (targetId) => {
        setResolvedId(targetId);
        try {
          const [artistData, songsData] = await Promise.all([
            subsonic.getArtist(targetId),
            subsonic.getArtistSongs(targetId, 40)
          ]);
          setArtist(artistData);
          setSongs(songsData);
          setIsStarred(!!artistData.starred);
          setIsLoading(false);
        } catch (err) {
          console.error(err);
          setIsLoading(false);
        }
      };

      if (id) {
        fetchArtistData(id);
      } else if (name) {
        subsonic.resolveArtistByName(name).then(resId => {
          if (resId) {
            fetchArtistData(resId);
          } else {
            console.error('Artist not found by name:', name);
            setIsLoading(false);
            setArtist(null);
          }
        });
      }
    }
  }, [subsonic, id, name]);

  if (isLoading) return <div className="p-8 text-center text-white">Loading Artist...</div>;
  if (!artist) return <div className="p-8 text-center text-white">Artist not found.</div>;

  const albums = artist.album || [];
  
  // Navidrome supports returning artist images if we ask for the artist ID as the coverArt
  const artistImageUrl = subsonic?.getCoverArtUrl(resolvedId, 400);

  const handlePlaySong = (index) => {
    playList(songs, index);
  };

  return (
    <div className="pb-24 pt-4 px-4">
      <div className="flex items-center mb-6">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full text-white">
          <ChevronLeft size={28} />
        </button>
      </div>

      <div className="flex flex-col items-center mb-8">
        <img 
          src={artistImageUrl} 
          alt={artist.name} 
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'flex';
          }}
          className="w-40 h-40 rounded-full object-cover shadow-2xl mb-4 border-4 border-white/10"
        />
        {/* Fallback initials if image fails or server doesn't have it */}
        <div style={{ display: 'none' }} className="w-40 h-40 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 items-center justify-center text-white text-6xl font-bold shadow-xl mb-4 border-4 border-white/10">
           {artist.name.charAt(0)}
        </div>
        
        <div className="flex items-center space-x-3 mt-4">
          <h1 className="text-3xl font-bold text-center text-white">{artist.name}</h1>
          <button 
            onClick={async () => {
              if (!subsonic) return;
              try {
                if (isStarred) {
                  await subsonic.unstar(artist.id, false, true);
                  setIsStarred(false);
                } else {
                  await subsonic.star(artist.id, false, true);
                  setIsStarred(true);
                }
              } catch (e) { console.error(e); }
            }}
            className={`p-2 rounded-full ${isStarred ? 'bg-blue-500/20 text-blue-400' : 'bg-white/10 text-white'}`}
          >
            <Star size={20} fill={isStarred ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="text-gray-400 mt-2">{artist.albumCount} albums</p>
      </div>

      {songs.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4 ml-2 text-white">Top Songs</h2>
          <div className="space-y-2">
            {songs.map((song, index) => {
              const isSongPlaying = currentSong?.id === song.id && isPlaying;
              return (
                <GlassCard 
                  key={`${song.id}-${index}`} 
                  className={`flex items-center p-3 cursor-pointer ${isSongPlaying ? 'ring-2 ring-blue-500 bg-white/20' : ''}`}
                  onClick={() => handlePlaySong(index)}
                >
                  <img src={subsonic?.getCoverArtUrl(song.coverArt, 100)} alt="" className="w-12 h-12 rounded-lg object-cover mr-4" />
                  <div className="flex-1 overflow-hidden">
                    <h4 className={`font-semibold truncate ${isSongPlaying ? 'text-blue-400' : 'text-white'}`}>{song.title}</h4>
                    <p className="text-sm text-gray-400 truncate">{song.album}</p>
                  </div>
                  {isSongPlaying && (
                    <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse mr-2 shadow-[0_0_10px_rgba(59,130,246,0.8)]"></div>
                  )}
                  <button 
                    onClick={(e) => { e.stopPropagation(); openOptions(song); }}
                    className="p-2 ml-1 text-gray-400 rounded-full"
                  >
                    <MoreVertical size={20} />
                  </button>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      <h2 className="text-xl font-bold mb-4 ml-2 text-white">Albums</h2>
      <div className="grid grid-cols-2 gap-4">
        {albums.map((album) => (
          <GlassCard 
            key={album.id} 
            className="flex flex-col items-center p-4 cursor-pointer"
            onClick={() => navigate(`/album/${album.id}`)}
          >
            <img 
              src={subsonic?.getCoverArtUrl(album.coverArt, 200) || 'https://via.placeholder.com/200?text=Album'} 
              alt={album.name} 
              className="w-full aspect-square rounded-lg object-cover mb-3 shadow-md"
            />
            <h4 className="font-semibold text-center text-sm text-white truncate w-full">{album.title || album.name}</h4>
            <p className="text-xs text-gray-400 mt-1">{album.year}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};

export default Artist;
