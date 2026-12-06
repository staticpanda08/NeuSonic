import React from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, Palette, Check } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const SettingsAppearance = () => {
  const navigate = useDelayedNavigate();
  const { theme, setTheme, themes } = useTheme();

  return (
    <div className="pb-24 pt-4 px-4 min-h-screen">
      <div className="flex items-center mb-8 sticky top-0 pt-4 pb-2 z-10">
        <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
          <ChevronLeft size={28} />
        </button>
        <h1 className="text-3xl font-bold">Appearance</h1>
      </div>

      <GlassCard className="p-4 space-y-4">
        <div className="flex items-center space-x-3 text-blue-400 mb-4">
          <Palette size={24} />
          <h2 className="text-xl font-semibold">Themes</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {themes.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`p-3 rounded-xl border flex items-center justify-between ${
                theme === t.id 
                  ? 'border-blue-500 bg-blue-500/10' 
                  : 'border-white/10 bg-black/40'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div 
                  className="w-6 h-6 rounded-full shadow-inner"
                  style={{ background: `linear-gradient(135deg, ${t.primary || '#3b82f6'}, ${t.secondary || '#8b5cf6'})` }}
                />
                <span className="font-medium text-sm text-white">{t.name}</span>
              </div>
              {theme === t.id && <Check size={16} className="text-blue-400" />}
            </button>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

export default SettingsAppearance;
