import React from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, Server, Plus, Trash2, Power } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const SettingsServer = () => {
  const navigate = useDelayedNavigate();
  const { servers, activeServerId, switchServer, removeServer, switchNetworkMode } = useAuth();

  return (
    <div className="pb-24 pt-4 px-4 min-h-screen">
      <div className="flex items-center mb-8 sticky top-0 pt-4 pb-2 z-10">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
        <h1 className="text-3xl font-bold">Servers</h1>
      </div>

      <GlassCard className="p-4 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3 text-blue-400">
            <Server size={24} />
            <h2 className="text-xl font-semibold">Your Servers</h2>
          </div>
          <button 
            onClick={() => navigate('/login')}
            className="p-2 bg-blue-500/20 text-blue-400 rounded-full"
            title="Add Server"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="space-y-3">
          {servers.map((server) => (
            <div 
              key={server.id} 
              className={`p-3 rounded-xl border ${server.id === activeServerId ? 'border-blue-500/50 bg-blue-500/10' : 'border-white/10 bg-black/20'}`}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1 overflow-hidden pr-2">
                  <h3 className="font-semibold text-white flex items-center space-x-2">
                    <span className="truncate">{server.name}</span>
                    {server.id === activeServerId && <span className="text-[10px] bg-blue-500 text-white px-2 py-0.5 rounded-full font-bold uppercase tracking-wide flex-shrink-0">Active</span>}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 truncate">{server.username} • {server.lanUrl || server.wanUrl}</p>
                </div>
                
                <div className="flex space-x-2 flex-shrink-0">
                  {server.id !== activeServerId && (
                    <button 
                      onClick={() => {
                        if (window.confirm(`Switch to ${server.name}? This will clear your current queue.`)) {
                          switchServer(server.id);
                        }
                      }}
                      className="p-1.5 text-green-400 rounded-lg bg-white/5"
                      title="Switch to this server"
                    >
                      <Power size={18} />
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to remove ${server.name}?`)) {
                        removeServer(server.id);
                      }
                    }}
                    className="p-1.5 text-red-400 rounded-lg bg-white/5"
                    title="Remove server"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              {server.id === activeServerId && server.lanUrl && server.wanUrl && (
                <div className="pt-2 border-t border-white/10 mt-2">
                  <p className="text-xs text-gray-400 mb-2">Network Mode</p>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => switchNetworkMode(server.id, 'auto')}
                      className={`flex-1 py-1 px-2 text-xs rounded-md ${server.mode === 'auto' ? 'bg-blue-500 text-white' : 'bg-white/5 text-gray-400'}`}
                    >
                      Auto
                    </button>
                    <button
                      onClick={() => switchNetworkMode(server.id, 'lan')}
                      className={`flex-1 py-1 px-2 text-xs rounded-md ${server.mode === 'lan' ? 'bg-blue-500 text-white' : 'bg-white/5 text-gray-400'}`}
                    >
                      LAN
                    </button>
                    <button
                      onClick={() => switchNetworkMode(server.id, 'wan')}
                      className={`flex-1 py-1 px-2 text-xs rounded-md ${server.mode === 'wan' ? 'bg-blue-500 text-white' : 'bg-white/5 text-gray-400'}`}
                    >
                      WAN
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

export default SettingsServer;
