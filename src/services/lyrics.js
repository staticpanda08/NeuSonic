export async function fetchLyrics(trackName, artistName, albumName) {
  try {
    const url = new URL('https://lrclib.net/api/get');
    url.searchParams.append('track_name', trackName);
    url.searchParams.append('artist_name', artistName);
    if (albumName) {
      url.searchParams.append('album_name', albumName);
    }
    
    const response = await fetch(url.toString());
    if (!response.ok) throw new Error('Lyrics not found');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch lyrics:', error);
    return null;
  }
}
