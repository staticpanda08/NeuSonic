import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { useAuth } from './contexts/AuthContext';
import { SongOptionsProvider } from './contexts/SongOptionsContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout/Layout';
import Login from './pages/Login/Login';
import Home from './pages/Home/Home';
import Search from './pages/Search/Search';
import Library from './pages/Library/Library';
import FullPlayer from './pages/FullPlayer/FullPlayer';
import Queue from './pages/Queue/Queue';
import Lyrics from './pages/Lyrics/Lyrics';
import Playlist from './pages/Playlist/Playlist';
import Album from './pages/Album/Album';
import Artist from './pages/Artist/Artist';
import Settings from './pages/Settings/Settings';
import SettingsServer from './pages/Settings/SettingsServer';
import SettingsPlayback from './pages/Settings/SettingsPlayback';
import SettingsAppearance from './pages/Settings/SettingsAppearance';
import SettingsEQ from './pages/Settings/SettingsEQ';
import History from './pages/History/History';
import AllSongs from './pages/AllSongs/AllSongs';
import { EQProvider } from './contexts/EQContext';
import GlobalRipple from './components/GlobalRipple/GlobalRipple';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  
  return children;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <GlobalRipple />
        <ThemeProvider>
          <EQProvider>
            <SongOptionsProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                
                <Route path="/" element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }>
                  <Route index element={<Home />} />
                  <Route path="search" element={<Search />} />
                  <Route path="library" element={<Library />} />
                  <Route path="player" element={<FullPlayer />} />
                  <Route path="queue" element={<Queue />} />
                  <Route path="lyrics" element={<Lyrics />} />
                  <Route path="playlist/:id" element={<Playlist />} />
                  <Route path="all-songs" element={<AllSongs />} />
                  <Route path="album/:id" element={<Album />} />
                  <Route path="artist/:id" element={<Artist />} />
                  <Route path="artist/name/:name" element={<Artist />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="settings/server" element={<SettingsServer />} />
                  <Route path="settings/playback" element={<SettingsPlayback />} />
                  <Route path="settings/appearance" element={<SettingsAppearance />} />
                  <Route path="settings/eq" element={<SettingsEQ />} />
                  <Route path="history" element={<History />} />
                </Route>
              </Routes>
            </SongOptionsProvider>
          </EQProvider>
        </ThemeProvider>
      </Router>
    </MotionConfig>
  );
}

export default App;
