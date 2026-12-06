import md5 from 'md5';

export class SubsonicService {
  constructor(baseUrl, username, password) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.username = username;
    this.rawPassword = password;
    this.version = '1.16.1';
    this.client = 'NeuSonic';
    this.salt = Math.random().toString(36).substring(2, 15);
    this.token = md5(password + this.salt);
  }

  getAuthParams() {
    return `u=${encodeURIComponent(this.username)}&t=${this.token}&s=${this.salt}&v=${this.version}&c=${this.client}&f=json`;
  }

  async fetchApi(endpoint, params = '') {
    const auth = this.getAuthParams();
    const separator = params ? '&' : '';
    const url = `${this.baseUrl}/rest/${endpoint}.view?${auth}${separator}${params}`;
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (data['subsonic-response'] && data['subsonic-response'].status === 'ok') {
        return data['subsonic-response'];
      }
      throw new Error(data['subsonic-response']?.error?.message || 'API Error');
    } catch (error) {
      console.error(`Subsonic API error [${endpoint}]:`, error);
      throw error;
    }
  }

  async ping() {
    return this.fetchApi('ping');
  }

  async getRandomSongs(size = 12) {
    const res = await this.fetchApi('getRandomSongs', `size=${size}`);
    return res.randomSongs?.song || [];
  }

  async getAllSongs(size = 10000) {
    try {
      // Navidrome limits getRandomSongs to 500. search3 with empty query can bypass this.
      const res = await this.fetchApi('search3', `query=%20&songCount=${size}`);
      let songs = res.searchResult3?.song || [];
      
      if (songs.length === 0) {
        // Fallback to getRandomSongs if search3 empty query returns nothing
        const fallback = await this.fetchApi('getRandomSongs', `size=${size}`);
        songs = fallback.randomSongs?.song || [];
      }
      
      return songs.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } catch (e) {
      const res = await this.fetchApi('getRandomSongs', `size=${size}`);
      const songs = res.randomSongs?.song || [];
      return songs.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    }
  }

  async getPlaylists() {
    const res = await this.fetchApi('getPlaylists');
    return res.playlists?.playlist || [];
  }

  async createPlaylist(name) {
    const res = await this.fetchApi('createPlaylist', `name=${encodeURIComponent(name)}`);
    return res.playlist;
  }

  async updatePlaylist(playlistId, songIdToAdd) {
    const res = await this.fetchApi('updatePlaylist', `playlistId=${playlistId}&songIdToAdd=${songIdToAdd}`);
    return res.playlist;
  }

  async removeSongFromPlaylist(playlistId, songIndexToRemove) {
    const res = await this.fetchApi('updatePlaylist', `playlistId=${playlistId}&songIndexToRemove=${songIndexToRemove}`);
    return res;
  }

  async updatePlaylistName(playlistId, name) {
    const res = await this.fetchApi('updatePlaylist', `playlistId=${playlistId}&name=${encodeURIComponent(name)}`);
    return res;
  }

  async deletePlaylist(id) {
    const res = await this.fetchApi('deletePlaylist', `id=${id}`);
    return res;
  }

  async uploadPlaylistCover(playlistId, file) {
    const loginRes = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: this.username, password: this.rawPassword })
    });
    
    if (!loginRes.ok) {
      throw new Error('Failed to authenticate with Navidrome internal API');
    }
    
    const loginData = await loginRes.json();
    const token = loginData.token;
    
    const formData = new FormData();
    formData.append('file', file);
    
    const uploadRes = await fetch(`${this.baseUrl}/api/playlist/${playlistId}/image`, {
      method: 'POST',
      headers: {
        'X-ND-Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    if (!uploadRes.ok) {
      throw new Error('Failed to upload playlist cover');
    }
    
    return true;
  }

  async getPlaylist(id) {
    const res = await this.fetchApi('getPlaylist', `id=${id}`);
    return res.playlist;
  }

  async getTopSongs(count = 12) {
    const res = await this.fetchApi('getTopSongs', `count=${count}`);
    return res.topSongs?.song || [];
  }

  async search(query) {
    const res = await this.fetchApi('search3', `query=${encodeURIComponent(query)}&songCount=20&albumCount=10&artistCount=10`);
    return res.searchResult3;
  }

  async getArtists() {
    const res = await this.fetchApi('getArtists');
    // Flatten index array
    return res.artists?.index?.reduce((acc, curr) => acc.concat(curr.artist), []) || [];
  }

  async getArtist(id) {
    const res = await this.fetchApi('getArtist', `id=${id}`);
    return res.artist;
  }

  async resolveArtistByName(name) {
    if (!name) return null;
    const lowerName = name.toLowerCase().trim();
    
    // Fetch all artists to build cache if not present
    if (!this.artistNameCache) {
      this.artistNameCache = new Map();
      const artists = await this.getArtists();
      artists.forEach(a => {
        if (a.name) {
          this.artistNameCache.set(a.name.toLowerCase().trim(), a.id);
        }
      });
    }
    
    return this.artistNameCache.get(lowerName) || null;
  }

  async getArtistSongs(artistId, limit = 40) {
    try {
      const artist = await this.getArtist(artistId);
      if (!artist) return [];
      
      let allSongs = [];
      
      // 1. Fetch songs from up to 5 albums
      if (artist.album) {
        const albumsToFetch = artist.album.slice(0, 5);
        const albumPromises = albumsToFetch.map(album => this.getAlbum(album.id));
        const albumDetails = await Promise.all(albumPromises);
        
        for (const album of albumDetails) {
          if (album && album.song) {
            allSongs = allSongs.concat(album.song);
          }
        }
      }

      // 2. Fetch featured songs by searching artist name
      const searchRes = await this.fetchApi('search3', `query=${encodeURIComponent(artist.name)}&songCount=${limit}`);
      const searchData = searchRes.searchResult3;
      
      if (searchData && searchData.song) {
        const lowerArtistName = artist.name.toLowerCase().trim();
        const featuredSongs = searchData.song.filter(song => {
           if (!song.artist) return false;
           // Split by slash, comma, or ampersand
           const splitNames = song.artist.split(/[/,;&]+/).map(n => n.trim().toLowerCase());
           return splitNames.includes(lowerArtistName);
        });
        allSongs = allSongs.concat(featuredSongs);
      }
      
      // Deduplicate songs by ID
      const uniqueSongsMap = new Map();
      allSongs.forEach(s => uniqueSongsMap.set(s.id, s));
      const uniqueSongs = Array.from(uniqueSongsMap.values());
      
      return uniqueSongs.slice(0, limit);
    } catch (e) {
      console.error('Failed to fetch artist songs:', e);
      return [];
    }
  }

  async getAlbumList(type = 'newest', size = 20) {
    const res = await this.fetchApi('getAlbumList', `type=${type}&size=${size}`);
    return res.albumList?.album || [];
  }

  async getAlbum(id) {
    const res = await this.fetchApi('getAlbum', `id=${id}`);
    return res.album;
  }

  async star(id, isAlbum = false, isArtist = false) {
    const params = isAlbum ? `albumId=${id}` : isArtist ? `artistId=${id}` : `id=${id}`;
    return this.fetchApi('star', params);
  }

  async unstar(id, isAlbum = false, isArtist = false) {
    const params = isAlbum ? `albumId=${id}` : isArtist ? `artistId=${id}` : `id=${id}`;
    return this.fetchApi('unstar', params);
  }

  async getStarred() {
    try {
      const res = await this.fetchApi('getStarred2');
      return res.starred2 || { song: [], album: [], artist: [] };
    } catch (e) {
      return { song: [], album: [], artist: [] };
    }
  }

  getCoverArtUrl(id, size = 300) {
    if (!id) return '';
    return `${this.baseUrl}/rest/getCoverArt.view?id=${id}&size=${size}&${this.getAuthParams()}`;
  }

  getStreamUrl(id) {
    if (!id) return '';
    return `${this.baseUrl}/rest/stream.view?id=${id}&${this.getAuthParams()}`;
  }

  async scrobble(id, submission = true) {
    return this.fetchApi('scrobble', `id=${id}&submission=${submission}`);
  }
}
