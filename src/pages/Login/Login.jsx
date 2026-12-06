import React, { useState } from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const Login = () => {
  const [name, setName] = useState('');
  const [lanUrl, setLanUrl] = useState('');
  const [wanUrl, setWanUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login, isAuthenticated } = useAuth();
  const navigate = useDelayedNavigate();

  const isAddingServer = isAuthenticated;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!lanUrl && !wanUrl) {
      setError('Please provide at least one Server URL (LAN or WAN).');
      return;
    }

    if (!name.trim()) {
      setError('Please provide a server name.');
      return;
    }

    setIsLoading(true);
    
    try {
      const success = await login(name.trim(), lanUrl, wanUrl, username, password);
      if (success) {
        if (isAddingServer) {
          navigate('/settings', { immediate: true });
        } else {
          navigate('/', { immediate: true });
        }
      } else {
        setError('Login failed. Please check your credentials and server URLs.');
      }
    } catch (err) {
      setError('An error occurred during login.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-4 relative bg-cover bg-center"
      style={{ backgroundImage: `url('/vinyl-bg.png')` }}
    >
      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-0"></div>
      
      {isAddingServer && (
        <button 
          onClick={() => navigate(-1)} 
          className="absolute top-8 left-4 p-2 bg-white/20 rounded-full z-10"
        >
          <ChevronLeft size={28} />
        </button>
      )}
      
      <GlassCard className="w-full max-w-md p-8 relative z-10">
        <h1 className="text-3xl font-bold text-center mb-2 text-white">
          NeuSonic
        </h1>
        <p className="text-center text-gray-300 dark:text-gray-400 mb-8 font-medium">
          {isAddingServer ? 'Add a new Navidrome server' : 'Connect to your server'}
        </p>
        
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-white">Server Name</label>
            <input 
              type="text" 
              required
              placeholder="e.g. My Seedbox, Home NAS"
              className="w-full px-4 py-2 rounded-lg bg-white/10 dark:bg-black/50 border border-white/20 dark:border-gray-700 focus:ring-2 focus:ring-white/50 outline-none transition-all text-white placeholder-gray-400"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white">Server URL (LAN)</label>
            <input 
              type="url" 
              placeholder="http://192.168.x.x:4533"
              className="w-full px-4 py-2 rounded-lg bg-white/10 dark:bg-black/50 border border-white/20 dark:border-gray-700 focus:ring-2 focus:ring-white/50 outline-none transition-all text-white placeholder-gray-400"
              value={lanUrl}
              onChange={(e) => setLanUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white">Server URL (WAN)</label>
            <input 
              type="url" 
              placeholder="https://your-navidrome-server.com"
              className="w-full px-4 py-2 rounded-lg bg-white/10 dark:bg-black/50 border border-white/20 dark:border-gray-700 focus:ring-2 focus:ring-white/50 outline-none transition-all text-white placeholder-gray-400"
              value={wanUrl}
              onChange={(e) => setWanUrl(e.target.value)}
            />
            <p className="text-xs text-gray-400 mt-1">Provide at least one URL. If you provide both, you can switch between them in Settings.</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 mt-2 text-white">Username</label>
            <input 
              type="text" 
              required
              className="w-full px-4 py-2 rounded-lg bg-white/10 dark:bg-black/50 border border-white/20 dark:border-gray-700 focus:ring-2 focus:ring-white/50 outline-none transition-all text-white placeholder-gray-400"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-white">Password</label>
            <input 
              type="password" 
              required
              className="w-full px-4 py-2 rounded-lg bg-white/10 dark:bg-black/50 border border-white/20 dark:border-gray-700 focus:ring-2 focus:ring-white/50 outline-none transition-all text-white placeholder-gray-400"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full mt-6 py-3 bg-white text-black font-bold rounded-lg disabled:opacity-50 shadow-lg shadow-white/10"
          >
            {isLoading ? 'Connecting...' : (isAddingServer ? 'Add Server' : 'Connect to Navidrome')}
          </button>
        </form>
      </GlassCard>
    </div>
  );
};

export default Login;
