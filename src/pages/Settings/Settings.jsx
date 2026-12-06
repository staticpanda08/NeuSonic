import React from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronRight, ChevronLeft, History as HistoryIcon, LogOut, Server, Sliders, Palette, Shield } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const Settings = () => {
  const navigate = useDelayedNavigate();
  const { logout, activeServerId, servers } = useAuth();
  
  const activeServer = servers.find(s => s.id === activeServerId);

  const menuItems = [
    {
      id: 'server',
      title: 'Servers',
      description: activeServer ? `Connected to ${activeServer.name}` : 'Manage your Subsonic servers',
      icon: <Server size={22} className="text-blue-400" />,
      path: '/settings/server'
    },
    {
      id: 'playback',
      title: 'Playback',
      description: 'Audio engine, gapless, crossfade & autoplay',
      icon: <Sliders size={22} className="text-purple-400" />,
      path: '/settings/playback'
    },
    {
      id: 'appearance',
      title: 'Appearance',
      description: 'Themes, colors & visual styling',
      icon: <Palette size={22} className="text-pink-400" />,
      path: '/settings/appearance'
    },
    {
      id: 'history',
      title: 'Listening History',
      description: 'View your recently played tracks',
      icon: <HistoryIcon size={22} className="text-yellow-400" />,
      path: '/history'
    }
  ];

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      logout();
      navigate('/login', { immediate: true });
    }
  };

  return (
    <div className="pb-24 pt-4 px-4 min-h-screen">
      <div className="flex items-center mb-8 sticky top-0 pt-4 pb-2 z-10">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
        <h1 className="text-3xl font-bold">Settings</h1>
      </div>

      <div className="space-y-4">
        
        <GlassCard className="overflow-hidden">
          {menuItems.map((item, index) => (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center justify-between p-4 text-left ${
                index !== menuItems.length - 1 ? 'border-b border-white/5' : ''
              }`}
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                  {item.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{item.description}</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-gray-500" />
            </button>
          ))}
        </GlassCard>

        <GlassCard className="overflow-hidden">
           <button
             onClick={handleLogout}
             className="w-full flex items-center justify-between p-4 text-left"
           >
             <div className="flex items-center space-x-4">
               <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                 <LogOut size={22} className="text-red-400" />
               </div>
               <div>
                 <h3 className="font-semibold text-red-400">Log Out</h3>
                 <p className="text-xs text-gray-400 mt-0.5">Disconnect from all servers</p>
               </div>
             </div>
           </button>
        </GlassCard>

        <div className="text-center pt-8 pb-4">
          <p className="text-xs text-gray-500 font-medium">NeuSonic v1.2.0</p>
          <p className="text-[10px] text-gray-600 mt-1">Built with React & Web Audio API</p>
        </div>

      </div>
    </div>
  );
};

export default Settings;
