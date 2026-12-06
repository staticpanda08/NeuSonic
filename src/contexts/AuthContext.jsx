import React, { createContext, useState, useEffect, useContext } from 'react';
import { SubsonicService } from '../services/subsonic';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [subsonic, setSubsonic] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const [servers, setServers] = useState([]);
  const [activeServerId, setActiveServerId] = useState(null);

  useEffect(() => {
    let savedServers = [];
    try {
      savedServers = JSON.parse(localStorage.getItem('neusonicServers')) || [];
    } catch (e) {}

    // Migration from old single-server format
    if (savedServers.length === 0) {
      const savedLan = localStorage.getItem('subsonicLanUrl') || '';
      const savedWan = localStorage.getItem('subsonicWanUrl') || '';
      const savedLegacy = localStorage.getItem('subsonicUrl') || '';
      const savedUser = localStorage.getItem('subsonicUser');
      const savedPass = localStorage.getItem('subsonicPass');
      const savedMode = localStorage.getItem('subsonicActiveMode') || 'lan';
      
      const initialLan = savedLan || savedLegacy;
      
      if ((initialLan || savedWan) && savedUser && savedPass) {
        const migratedServer = {
          id: Date.now().toString(),
          name: 'My Navidrome',
          lanUrl: initialLan,
          wanUrl: savedWan,
          activeMode: savedMode,
          username: savedUser,
          password: savedPass
        };
        savedServers = [migratedServer];
        localStorage.setItem('neusonicServers', JSON.stringify(savedServers));
        localStorage.setItem('neusonicActiveServerId', migratedServer.id);
        
        // Clean up old keys
        localStorage.removeItem('subsonicLanUrl');
        localStorage.removeItem('subsonicWanUrl');
        localStorage.removeItem('subsonicUrl');
        localStorage.removeItem('subsonicUser');
        localStorage.removeItem('subsonicPass');
        localStorage.removeItem('subsonicActiveMode');
      }
    }

    setServers(savedServers);
    const savedActiveId = localStorage.getItem('neusonicActiveServerId');
    const activeServer = savedServers.find(s => s.id === savedActiveId) || savedServers[0];

    if (activeServer) {
      setActiveServerId(activeServer.id);
      
      const finalUrl = activeServer.activeMode === 'lan' ? (activeServer.lanUrl || activeServer.wanUrl) : (activeServer.wanUrl || activeServer.lanUrl);
      
      if (finalUrl) {
        const service = new SubsonicService(finalUrl, activeServer.username, activeServer.password);
        service.ping()
          .then(() => {
            setSubsonic(service);
            setIsAuthenticated(true);
          })
          .catch(() => {
            setIsAuthenticated(false);
          })
          .finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (name, lan, wan, username, password) => {
    const targetUrl = lan || wan;
    if (!targetUrl) return false;

    const service = new SubsonicService(targetUrl, username, password);
    try {
      await service.ping();
      
      const mode = lan ? 'lan' : 'wan';
      const newServer = {
        id: Date.now().toString(),
        name: name || 'New Server',
        lanUrl: lan || '',
        wanUrl: wan || '',
        activeMode: mode,
        username,
        password
      };
      
      const updatedServers = [...servers, newServer];
      setServers(updatedServers);
      setActiveServerId(newServer.id);
      
      localStorage.setItem('neusonicServers', JSON.stringify(updatedServers));
      localStorage.setItem('neusonicActiveServerId', newServer.id);
      
      setSubsonic(service);
      setIsAuthenticated(true);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const switchServer = (id) => {
    const server = servers.find(s => s.id === id);
    if (!server) return false;

    localStorage.setItem('neusonicActiveServerId', id);
    
    // Clear playback state before reloading so the new server starts fresh
    localStorage.removeItem('neusonic_queue');
    localStorage.removeItem('neusonic_currentIndex');
    localStorage.removeItem('neusonic_history');
    
    // Force a full reload to reset all states (playlists, albums, current song, etc)
    window.location.href = '/';
    return true;
  };

  const removeServer = (id) => {
    const updatedServers = servers.filter(s => s.id !== id);
    setServers(updatedServers);
    localStorage.setItem('neusonicServers', JSON.stringify(updatedServers));
    
    if (activeServerId === id) {
      if (updatedServers.length > 0) {
        switchServer(updatedServers[0].id);
      } else {
        logout();
      }
    }
  };

  const switchNetworkMode = (mode) => {
    const activeServer = servers.find(s => s.id === activeServerId);
    if (!activeServer) return false;
    
    const targetUrl = mode === 'lan' ? activeServer.lanUrl : activeServer.wanUrl;
    if (!targetUrl) return false;

    const updatedServers = servers.map(s => 
      s.id === activeServerId ? { ...s, activeMode: mode } : s
    );
    setServers(updatedServers);
    localStorage.setItem('neusonicServers', JSON.stringify(updatedServers));

    const service = new SubsonicService(targetUrl, activeServer.username, activeServer.password);
    setSubsonic(service);
    return true;
  };

  const logout = () => {
    localStorage.removeItem('neusonicServers');
    localStorage.removeItem('neusonicActiveServerId');
    localStorage.removeItem('neusonic_queue');
    localStorage.removeItem('neusonic_currentIndex');
    localStorage.removeItem('neusonic_history');
    setServers([]);
    setActiveServerId(null);
    setSubsonic(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ 
      subsonic, isAuthenticated, loading, login, logout, 
      servers, activeServerId, switchServer, removeServer, switchNetworkMode
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
