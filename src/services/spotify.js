class SpotifyService {
  constructor(clientId, clientSecret) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  async getToken() {
    if (this.token && Date.now() < this.tokenExpiresAt) {
      return this.token;
    }

    if (!this.clientId || !this.clientSecret) {
      throw new Error("Missing Spotify credentials");
    }

    const auth = btoa(`${this.clientId}:${this.clientSecret}`);
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials'
    });

    if (!res.ok) {
      throw new Error("Failed to authenticate with Spotify API");
    }

    const data = await res.json();
    this.token = data.access_token;
    this.tokenExpiresAt = Date.now() + (data.expires_in * 1000) - 60000; // 1 min buffer
    return this.token;
  }

  async searchTrack(title, artist) {
    const token = await this.getToken();
    const query = encodeURIComponent(`track:${title} artist:${artist}`);
    const res = await fetch(`https://api.spotify.com/v1/search?q=${query}&type=track&limit=1`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) return null;
    const data = await res.json();
    if (data.tracks && data.tracks.items.length > 0) {
      return data.tracks.items[0].id;
    }
    return null;
  }

  async getRecommendations(title, artist, limit = 20) {
    try {
      const trackId = await this.searchTrack(title, artist);
      if (!trackId) {
        console.warn("Spotify: Could not find seed track for recommendations.");
        return [];
      }

      const token = await this.getToken();
      const res = await fetch(`https://api.spotify.com/v1/recommendations?seed_tracks=${trackId}&limit=${limit}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) throw new Error("Failed to fetch Spotify recommendations");
      
      const data = await res.json();
      return data.tracks.map(t => ({
        title: t.name,
        artist: t.artists[0].name
      }));
    } catch (error) {
      console.error("SpotifyService getRecommendations Error:", error);
      return [];
    }
  }
}

export default SpotifyService;
