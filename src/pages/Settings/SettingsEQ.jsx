import React from 'react';
import { useDelayedNavigate } from '../../hooks/useDelayedNavigate';
import { ChevronLeft, Sliders, RotateCcw } from 'lucide-react';
import { useEQ } from '../../contexts/EQContext';
import GlassCard from '../../components/GlassCard/GlassCard';

const VerticalSlider = ({ label, value, onChange }) => (
  <div className="flex flex-col items-center justify-center flex-1">
    <span className="text-[10px] text-white font-medium mb-4">{value > 0 ? `+${value}` : value}</span>
    <div className="h-32 w-4 flex items-center justify-center relative my-2">
      <input
        type="range"
        min="-12" max="12" step="1"
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-32 h-1 absolute -rotate-90 accent-blue-500 bg-white/10 rounded-lg appearance-none cursor-pointer"
        style={{ transformOrigin: 'center', WebkitAppearance: 'none' }}
      />
    </div>
    <span className="text-[9px] text-gray-400 mt-4 whitespace-nowrap">{label}</span>
  </div>
);

const SettingsEQ = () => {
  const navigate = useDelayedNavigate();
  const { eqBands, updateEqBand, resetEq, preamp, setPreamp, limiterEnabled, setLimiterEnabled, advancedEngine } = useEQ();

  if (!advancedEngine) {
    return (
      <div className="pb-24 pt-4 px-4 min-h-screen flex flex-col items-center justify-center text-center">
        <Sliders size={48} className="text-gray-600 mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Advanced Engine Disabled</h2>
        <p className="text-sm text-gray-400 mb-6">Enable the Advanced Audio Engine in Playback settings to use the 10-Band Equalizer.</p>
        <button onClick={() => navigate(-1)} className="px-6 py-2 bg-white/10 rounded-full">
          Go Back
        </button>
      </div>
    );
  }

  const bands = [
    { freq: 31, label: '31' },
    { freq: 62, label: '62' },
    { freq: 125, label: '125' },
    { freq: 250, label: '250' },
    { freq: 500, label: '500' },
    { freq: 1000, label: '1k' },
    { freq: 2000, label: '2k' },
    { freq: 4000, label: '4k' },
    { freq: 8000, label: '8k' },
    { freq: 16000, label: '16k' }
  ];

  return (
    <div className="pb-24 pt-4 px-4 min-h-screen">
      <div className="flex items-center justify-between mb-8 sticky top-0 pt-4 pb-2 z-10 bg-black/80 backdrop-blur-md">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="mr-4 p-2 rounded-full">
            <ChevronLeft size={28} />
          </button>
          <h1 className="text-2xl font-bold">10-Band EQ</h1>
        </div>
        <button onClick={resetEq} className="p-2 rounded-full text-gray-400" title="Reset EQ">
          <RotateCcw size={20} />
        </button>
      </div>

      <div className="space-y-4">
        <GlassCard className="p-4 overflow-x-auto custom-scrollbar">
          <div className="flex justify-between items-center min-w-[320px] pb-2">
            {bands.map(b => (
              <VerticalSlider 
                key={b.freq} 
                label={b.label} 
                value={eqBands[b.freq]} 
                onChange={(val) => updateEqBand(b.freq, val)} 
              />
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-4 space-y-6">
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-medium text-white text-sm">Preamp (Gain)</h3>
              <span className="text-xs text-blue-400 font-medium">{preamp > 0 ? `+${preamp}` : preamp} dB</span>
            </div>
            <input 
              type="range" 
              min="-12" max="12" step="0.5" 
              value={preamp} 
              onChange={(e) => setPreamp(parseFloat(e.target.value))}
              className="w-full accent-blue-500 bg-white/10 rounded-lg h-1 appearance-none cursor-pointer"
            />
            <p className="text-[10px] text-gray-400 mt-2">Adjust overall gain to prevent clipping when boosting frequencies.</p>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <div>
              <h3 className="font-medium text-white text-sm">Dynamic Limiter</h3>
              <p className="text-[10px] text-gray-400">Prevents audio distortion during loud peaks.</p>
            </div>
            <button 
              onClick={() => setLimiterEnabled(!limiterEnabled)}
              className={`w-10 h-5 rounded-full transition-colors relative flex-shrink-0 ${limiterEnabled ? 'bg-blue-500' : 'bg-gray-600'}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform`} style={{ transform: limiterEnabled ? 'translateX(22px)' : 'translateX(2px)' }} />
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default SettingsEQ;
