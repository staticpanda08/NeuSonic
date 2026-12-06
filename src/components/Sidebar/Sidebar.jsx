import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Search, Library, ListMusic, Users, Disc, Settings, Music } from 'lucide-react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';

const Sidebar = () => {
  const navigate = useDelayedNavigate();
  const mainLinks = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/library', icon: Library, label: 'Library' },
  ];

  // While we might not have dedicated pages for Playlists/Artists/Albums at root level 
  // (they are usually inside Library), we can still add them or link to library tabs if needed.
  // Assuming the user wants them directly accessible based on the wireframe.
  const libraryLinks = [
    { to: '/library?tab=playlists', icon: ListMusic, label: 'Playlists' },
    { to: '/library?tab=artists', icon: Users, label: 'Artists' },
    { to: '/library?tab=albums', icon: Disc, label: 'Albums' },
  ];

  return (
    <aside className="hidden md:flex flex-col w-64 bg-black/40 backdrop-blur-3xl border-r border-white/5 h-full z-50 py-6 px-4 shrink-0">
      <div className="flex items-center space-x-3 mb-10 px-2">
        <img src="/logo.png" alt="NeuSonic" className="w-10 h-10 rounded-xl object-cover shadow-lg shadow-black/50" />
        <h1 className="text-2xl font-black text-white tracking-tight">NeuSonic</h1>
      </div>

      <nav className="flex-1 overflow-y-auto space-y-8">
        <div className="space-y-1">
          <p className="px-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Discover</p>
          {mainLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigate(item.to);
              }}
              className={({ isActive }) =>
                `flex items-center space-x-4 px-3 py-3 rounded-xl ${
                  isActive 
                    ? 'bg-white/10 text-white font-semibold shadow-inner' 
                    : 'text-gray-400 font-medium'
                }`
              }
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Your Library</p>
          {libraryLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                navigate(item.to);
              }}
              className={({ isActive }) =>
                `flex items-center space-x-4 px-3 py-3 rounded-xl ${
                  isActive 
                    ? 'bg-white/10 text-white font-semibold shadow-inner' 
                    : 'text-gray-400 font-medium'
                }`
              }
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="mt-auto pt-6 border-t border-white/5">
        <NavLink
          to="/settings"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            navigate('/settings');
          }}
          className={({ isActive }) =>
            `flex items-center space-x-4 px-3 py-3 rounded-xl ${
              isActive 
                ? 'bg-white/10 text-white font-semibold shadow-inner' 
                : 'text-gray-400 font-medium'
            }`
          }
        >
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
};

export default Sidebar;
