import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useDelayedNavigate } from '../hooks/useDelayedNavigate';
import { usePlayer } from './PlayerContext';
import { useAuth } from './AuthContext';
import { Play, ListPlus, User, Disc, StopCircle, Info, ChevronLeft, PlusSquare, Trash2, Clock } from 'lucide-react';

const SongOptionsContext = createContext();

export const useSongOptions = () => useContext(SongOptionsContext);

export const SongOptionsProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [song, setSong] = useState(null);
  const [activeView, setActiveView] = useState('main');
  const [playlists, setPlaylists] = useState([]);
  const { playNext, addToQueue, stopAfterTrackId, setStopAfterTrackId, sleepTimerTarget, setSleepTimerTarget } = usePlayer();
  const { subsonic } = useAuth();
  const navigate = useDelayedNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const openOptions = (songObj) => {
    setSong(songObj);
    setActiveView('main');
    setIsOpen(true);
  };

  const closeOptions = () => {
    setIsOpen(false);
    setTimeout(() => {
      setSong(null);
      setActiveView('main');
    }, 300);
  };

  const handleAction = (action) => {
    if (!song) return;
    
    switch (action) {
      case 'stopAfter':
        setStopAfterTrackId(stopAfterTrackId === song.queueId ? null : song.queueId);
        closeOptions();
        break;
      case 'playNext':
        playNext(song);
        closeOptions();
        break;
      case 'addToQueue':
        addToQueue(song);
        closeOptions();
        break;
      case 'addToPlaylistList':
        subsonic.getPlaylists().then(pl => {
          setPlaylists(pl);
          setActiveView('playlists');
        }).catch(console.error);
        break;
      case 'sleepTimer':
        setActiveView('sleepTimer');
        break;
      case 'removeFromPlaylist':
        if (song.playlistId !== undefined && song.songIndex !== undefined) {
          subsonic.removeSongFromPlaylist(song.playlistId, song.songIndex)
            .then(() => {
              if (song.refreshPlaylist) song.refreshPlaylist();
              closeOptions();
            })
            .catch(console.error);
        }
        break;
      case 'viewArtist':
        if (song.artist) {
          const artists = song.artist.split(/([/,;&])/).map(a => a.trim()).filter(a => a && !a.match(/[/,;&]/));
          if (artists.length > 1) {
            setActiveView('artists');
          } else {
            if (song.artistId) {
              navigate(`/artist/${song.artistId}`);
            } else {
              navigate(`/artist/name/${encodeURIComponent(artists[0])}`);
            }
            closeOptions();
          }
        }
        break;
      case 'songInfo':
        setActiveView('info');
        break;
      case 'viewAlbum':
        if (song.albumId) navigate(`/album/${song.albumId}`);
        closeOptions();
        break;
      default:
        break;
    }
  };

  return (
    <SongOptionsContext.Provider value={{ openOptions }}>
      {children}
      
      {isOpen && (
        <div 
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm transition-opacity"
          onClick={closeOptions}
        />
      )}

      <div 
        className={`fixed bottom-0 left-0 right-0 z-[70] transition-transform duration-300 ease-out transform ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div className="bg-black/80 backdrop-blur-3xl border-t border-white/10 rounded-t-3xl pb-10 pt-4 px-4 shadow-2xl max-h-[85vh] overflow-y-auto">
          <div className="w-12 h-1.5 bg-gray-600 rounded-full mx-auto mb-6 shrink-0"></div>
          
          {song && activeView === 'main' && (
            <div className="flex items-center space-x-4 mb-6 px-2">
              <img src={subsonic?.getCoverArtUrl(song.coverArt, 100)} className="w-16 h-16 rounded-lg object-cover shadow-lg bg-gray-800" alt="" />
              <div className="flex-1 overflow-hidden">
                <h3 className="text-xl font-bold text-white truncate">{song.title}</h3>
                <p className="text-gray-400 truncate">{song.artist}</p>
              </div>
            </div>
          )}

          {activeView === 'main' && (
            <div className="space-y-2">
              {song && song.queueId && (
                <button onClick={() => handleAction('stopAfter')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                  <StopCircle size={22} className={stopAfterTrackId === song.queueId ? 'text-red-400' : 'text-orange-400'} />
                  <span className="font-medium text-lg">
                    {stopAfterTrackId === song.queueId ? 'Cancel stop after track' : 'Stop after this track'}
                  </span>
                </button>
              )}
              <button onClick={() => handleAction('playNext')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <Play size={22} className="text-blue-400" />
                <span className="font-medium text-lg">Play Next</span>
              </button>
              <button onClick={() => handleAction('addToQueue')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <ListPlus size={22} className="text-green-400" />
                <span className="font-medium text-lg">Add to Queue</span>
              </button>
              <button onClick={() => handleAction('sleepTimer')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <Clock size={22} className="text-orange-400" />
                <span className="font-medium text-lg">Sleep Timer</span>
              </button>
              <button onClick={() => handleAction('addToPlaylistList')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <PlusSquare size={22} className="text-yellow-400" />
                <span className="font-medium text-lg">Add to Playlist</span>
              </button>
              {song && song.playlistId !== undefined && song.songIndex !== undefined && (
                <button onClick={() => handleAction('removeFromPlaylist')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                  <Trash2 size={22} className="text-red-400" />
                  <span className="font-medium text-lg">Remove from Playlist</span>
                </button>
              )}
              <button onClick={() => handleAction('viewArtist')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <User size={22} className="text-purple-400" />
                <span className="font-medium text-lg">View Artist</span>
              </button>
              <button onClick={() => handleAction('viewAlbum')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <Disc size={22} className="text-pink-400" />
                <span className="font-medium text-lg">View Album</span>
              </button>
              <button onClick={() => handleAction('songInfo')} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                <Info size={22} className="text-teal-400" />
                <span className="font-medium text-lg">Song Info</span>
              </button>
            </div>
          )}

          {activeView === 'artists' && song && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 mb-4 text-white">
                 <button onClick={() => setActiveView('main')} className="p-2 rounded-full"><ChevronLeft size={24} /></button>
                 <span className="font-bold text-lg">Artists</span>
              </div>
              {song.artist.split(/([/,;&])/).map(a => a.trim()).filter(a => a && !a.match(/[/,;&]/)).map((artistName, i) => (
                <button key={i} onClick={() => {
                  if (i === 0 && song.artistId) navigate(`/artist/${song.artistId}`);
                  else navigate(`/artist/name/${encodeURIComponent(artistName)}`);
                  closeOptions();
                }} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                  <User size={22} className="text-purple-400" />
                  <span className="font-medium text-lg truncate">{artistName}</span>
                </button>
              ))}
            </div>
          )}

          {activeView === 'sleepTimer' && song && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 mb-4 text-white">
                 <button onClick={() => setActiveView('main')} className="p-2 rounded-full"><ChevronLeft size={24} /></button>
                 <span className="font-bold text-lg">Sleep Timer</span>
              </div>
              <div className="bg-white/5 rounded-2xl p-2 shadow-inner border border-white/5">
                {[5, 15, 30, 45, 60].map(mins => (
                  <button 
                    key={mins}
                    onClick={() => {
                      setSleepTimerTarget(Date.now() + mins * 60 * 1000);
                      closeOptions();
                    }}
                    className="w-full flex items-center justify-between p-4 rounded-xl text-white font-medium"
                  >
                    <span>{mins} minutes</span>
                  </button>
                ))}
                <div className="h-px bg-white/10 my-2 mx-4"></div>
                <button 
                  onClick={() => {
                    setSleepTimerTarget(null);
                    closeOptions();
                  }}
                  className="w-full flex items-center justify-between p-4 rounded-xl text-red-400 font-medium"
                >
                  <span>Off</span>
                </button>
              </div>
            </div>
          )}

          {activeView === 'playlists' && song && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 mb-4 text-white">
                 <button onClick={() => setActiveView('main')} className="p-2 rounded-full"><ChevronLeft size={24} /></button>
                 <span className="font-bold text-lg">Add to Playlist</span>
              </div>
              {playlists.length === 0 ? (
                <p className="text-gray-400 text-center py-4">No playlists found.</p>
              ) : (
                playlists.map(p => (
                  <button key={p.id} onClick={async () => {
                    try {
                      await subsonic.updatePlaylist(p.id, song.id);
                      closeOptions();
                    } catch(e) { console.error(e); }
                  }} className="w-full flex items-center space-x-4 p-4 rounded-xl text-white">
                    <img src={subsonic?.getCoverArtUrl(p.coverArt, 100) || 'https://via.placeholder.com/100?text=P'} alt="" className="w-12 h-12 rounded-lg object-cover" />
                    <span className="font-medium text-lg truncate flex-1 text-left">{p.name}</span>
                  </button>
                ))
              )}
            </div>
          )}

          {activeView === 'info' && song && (
            <div className="space-y-4 text-white">
              <div className="flex items-center space-x-2 mb-2">
                 <button onClick={() => setActiveView('main')} className="p-2 rounded-full"><ChevronLeft size={24} /></button>
                 <span className="font-bold text-lg">Song Info</span>
              </div>
              
              <div className="bg-white/5 rounded-2xl p-5 space-y-4 shadow-inner border border-white/5">
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Song</span>
                  <span className="font-medium text-right break-words">{song.title}</span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Artist</span>
                  <span className="font-medium text-right break-words">{song.artist}</span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Album</span>
                  <span className="font-medium text-right break-words">{song.album || 'Unknown'}</span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Year</span>
                  <span className="font-medium text-right break-words">{song.year || 'Unknown'}</span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Genre</span>
                  <span className="font-medium text-right break-words">{song.genre || 'Unknown'}</span>
                </div>
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Format</span>
                  <span className="font-medium text-right break-words">{song.suffix?.toUpperCase() || 'Unknown'} {song.bitRate ? `${song.bitRate}kbps` : ''}</span>
                </div>
                {song.duration && (
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Duration</span>
                  <span className="font-medium text-right break-words">{Math.floor(song.duration / 60)}:{Math.floor(song.duration % 60).toString().padStart(2, '0')}</span>
                </div>
                )}
                {song.size && (
                <div className="flex justify-between items-start gap-4">
                  <span className="text-gray-400 shrink-0">Size</span>
                  <span className="font-medium text-right break-words">{(song.size / (1024 * 1024)).toFixed(2)} MB</span>
                </div>
                )}
              </div>
            </div>
          )}
          
          <button onClick={closeOptions} className="mt-4 w-full p-4 bg-white/10 rounded-xl font-bold text-white">
            Cancel
          </button>
        </div>
      </div>
    </SongOptionsContext.Provider>
  );
};
