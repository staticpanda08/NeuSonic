import React, { createContext, useContext, useState, useEffect } from 'react';

const EQContext = createContext();

export const EQProvider = ({ children }) => {
  const [advancedEngine, setAdvancedEngine] = useState(() => {
    return localStorage.getItem('neusonic_advancedEngine') === 'true';
  });

  const [replayGain, setReplayGain] = useState(() => {
    return localStorage.getItem('neusonic_replayGain') !== 'false';
  });

  const [preamp, setPreamp] = useState(() => {
    const saved = localStorage.getItem('neusonic_preamp');
    return saved ? parseFloat(saved) : 0; // dB
  });

  const [limiterEnabled, setLimiterEnabled] = useState(() => {
    return localStorage.getItem('neusonic_limiterEnabled') !== 'false';
  });

  const [eqBands, setEqBands] = useState(() => {
    const saved = localStorage.getItem('neusonic_eqBands');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    // 10 bands from 31Hz to 16kHz, values in dB (-12 to +12)
    return {
      31: 0, 62: 0, 125: 0, 250: 0, 500: 0,
      1000: 0, 2000: 0, 4000: 0, 8000: 0, 16000: 0
    };
  });

  useEffect(() => {
    localStorage.setItem('neusonic_advancedEngine', advancedEngine);
    localStorage.setItem('neusonic_replayGain', replayGain);
    localStorage.setItem('neusonic_preamp', preamp);
    localStorage.setItem('neusonic_limiterEnabled', limiterEnabled);
    localStorage.setItem('neusonic_eqBands', JSON.stringify(eqBands));
    
    // Dispatch event so PlayerContext can re-apply settings without full reload when possible
    window.dispatchEvent(new Event('neusonic_eq_changed'));
  }, [advancedEngine, replayGain, preamp, limiterEnabled, eqBands]);

  const updateEqBand = (freq, value) => {
    setEqBands(prev => ({ ...prev, [freq]: value }));
  };

  const resetEq = () => {
    setEqBands({
      31: 0, 62: 0, 125: 0, 250: 0, 500: 0,
      1000: 0, 2000: 0, 4000: 0, 8000: 0, 16000: 0
    });
    setPreamp(0);
  };

  return (
    <EQContext.Provider value={{
      advancedEngine, setAdvancedEngine,
      replayGain, setReplayGain,
      preamp, setPreamp,
      limiterEnabled, setLimiterEnabled,
      eqBands, updateEqBand, resetEq
    }}>
      {children}
    </EQContext.Provider>
  );
};

export const useEQ = () => useContext(EQContext);
