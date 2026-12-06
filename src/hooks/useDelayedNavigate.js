import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export const NAVIGATION_DELAY_MS = 150;

export const useDelayedNavigate = (defaultDelay = NAVIGATION_DELAY_MS) => {
  const navigate = useNavigate();
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return useCallback((to, options) => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (options && options.immediate) {
      const rest = { ...options };
      delete rest.immediate;
      navigate(to, rest);
      return;
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      navigate(to, options);
    }, defaultDelay);
  }, [navigate, defaultDelay]);
};
