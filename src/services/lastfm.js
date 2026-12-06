export class LastfmService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://ws.audioscrobbler.com/2.0/';
  }

  async getSimilarTracks(artist, track, limit = 50) {
    if (!this.apiKey) {
      console.warn("Last.fm API key is missing.");
      return [];
    }
    
    if (!artist || !track) {
      return [];
    }

    try {
      const url = `${this.baseUrl}?method=track.getsimilar&artist=${encodeURIComponent(artist)}&track=${encodeURIComponent(track)}&api_key=${this.apiKey}&format=json&limit=${limit}&autocorrect=1`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.error) {
        console.error("Last.fm API error:", data.message);
        return [];
      }
      
      if (data.similartracks && data.similartracks.track) {
        // Handle case where track is a single object instead of array if 1 result
        return Array.isArray(data.similartracks.track) 
          ? data.similartracks.track 
          : [data.similartracks.track];
      }
      
      return [];
    } catch (error) {
      console.error("Failed to fetch from Last.fm:", error);
      return [];
    }
  }
}
