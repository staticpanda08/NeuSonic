const YTMusic = require('ytmusic-api').default;

module.exports = async (req, res) => {
  const { title, artist } = req.query;
  
  if (!title || !artist) {
    return res.status(400).json({ error: 'Missing title or artist' });
  }

  try {
    // We instantiate a new class for every request because serverless environments
    // can spin up and down rapidly, but it's lightweight enough.
    const ytmusic = new YTMusic();
    await ytmusic.initialize();
    
    const query = `${title} ${artist}`;
    const searchResults = await ytmusic.searchSongs(query);
    
    if (!searchResults || searchResults.length === 0) {
      return res.status(200).json({ recommendations: [] });
    }

    const seedTrackId = searchResults[0].videoId;
    const upNext = await ytmusic.getUpNext(seedTrackId);
    
    if (!upNext || upNext.length === 0) {
      return res.status(200).json({ recommendations: [] });
    }

    const startIndex = upNext[0].videoId === seedTrackId ? 1 : 0;
    const recommendations = upNext.slice(startIndex, startIndex + 20).map(t => ({
      title: t.name,
      artist: t.artists ? t.artists.map(a => a.name).join(', ') : 'Unknown Artist'
    }));
    
    res.status(200).json({ recommendations });
  } catch (error) {
    console.error("YTMusic API Error:", error);
    res.status(500).json({ error: error.message });
  }
};
