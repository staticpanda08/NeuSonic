class YTMusicService {
  async getRecommendations(title, artist) {
    try {
      const url = `/api/ytmusic?title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }
      
      const data = await response.json();
      return data.recommendations || [];
    } catch (error) {
      console.error("YTMusicService getRecommendations Error:", error);
      return [];
    }
  }
}

export default YTMusicService;
