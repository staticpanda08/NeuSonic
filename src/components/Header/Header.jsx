import React from 'react';
import { useLocation } from 'react-router-dom';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { Settings } from 'lucide-react';

const Header = ({ isVisible }) => {
  const navigate = useDelayedNavigate();
  const location = useLocation();
  const pathname = location.pathname;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Hide header completely on these routes as they have their own specific headers
  if (
    pathname.startsWith('/playlist/') || 
    pathname.startsWith('/album/') || 
    pathname.startsWith('/artist/') ||
    pathname === '/settings'
  ) {
    return null;
  }

  const getHeaderText = () => {
    if (pathname === '/search') return 'Search';
    if (pathname === '/library') return 'Library';
    if (pathname === '/all-songs') return 'All Songs';
    if (pathname === '/history') return 'History';
    return getGreeting(); // Default for Home (/)
  };

  return (
    <header
      className={`fixed top-0 left-0 md:left-64 right-0 z-40 transition-transform duration-300 bg-gradient-to-b from-black via-black/90 to-transparent pt-8 pb-10 px-6 ${
        isVisible ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      <div className="flex justify-between items-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white py-1 drop-shadow-md truncate pr-4">
          {getHeaderText()}
        </h1>
        <button 
          onClick={() => navigate('/settings')}
          className="md:hidden p-2.5 bg-white/5 backdrop-blur-md border border-white/10 shadow-lg rounded-full"
        >
          <Settings size={22} className="text-white" />
        </button>
      </div>
    </header>
  );
};

export default Header;
