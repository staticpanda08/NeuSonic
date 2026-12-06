import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Search, Library } from 'lucide-react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';

const BottomNav = ({ isVisible }) => {
  const navigate = useDelayedNavigate();
  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/library', icon: Library, label: 'Library' },
  ];

  return (
    <nav className="w-full mb-4">
      <div className="glass-card mx-4 px-6 py-3 flex justify-between items-center rounded-2xl">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigate(item.to);
            }}
            className={({ isActive }) =>
              `flex flex-col items-center p-2 rounded-xl ${
                isActive ? 'text-white' : 'text-gray-400'
              }`
            }
          >
            <item.icon size={24} />
            <span className="text-xs mt-1 font-medium">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
