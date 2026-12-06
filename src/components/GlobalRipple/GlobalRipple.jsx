import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const INTERACTIVE_SELECTOR =
  'button:not(:disabled), a[href], [role="button"], .glass-card.cursor-pointer, .cursor-pointer';

const EXCLUDED_SELECTOR = 'input, textarea, select, option, [data-no-ripple], .touch-none';

const GlobalRipple = () => {
  const location = useLocation();
  const activeOverlaysRef = useRef(new Set());

  useEffect(() => {
    // Clean up any lingering ripples smoothly when the route changes
    activeOverlaysRef.current.forEach((overlay) => {
      overlay.style.transition = 'opacity 60ms ease-out';
      overlay.style.opacity = '0';
      setTimeout(() => {
        overlay.remove();
        activeOverlaysRef.current.delete(overlay);
      }, 65);
    });
  }, [location.key]);

  useEffect(() => {
    const overlays = activeOverlaysRef.current;

    const handleClick = (e) => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest(EXCLUDED_SELECTOR)) return;

      const target = e.target.closest(INTERACTIVE_SELECTOR);
      if (!target || target.matches(EXCLUDED_SELECTOR)) return;
      if (target.disabled || target.getAttribute('aria-disabled') === 'true') return;

      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (rect.height >= window.innerHeight * 0.85) return;

      const isKeyboard = e.clientX === 0 && e.clientY === 0;
      const x = isKeyboard ? rect.width / 2 : e.clientX - rect.left;
      const y = isKeyboard ? rect.height / 2 : e.clientY - rect.top;

      const maxX = Math.max(x, rect.width - x);
      const maxY = Math.max(y, rect.height - y);
      const size = Math.max(Math.hypot(maxX, maxY) * 2.35, 48);

      const overlay = document.createElement('span');
      overlay.className = 'neusonic-ripple-overlay';
      overlay.style.left = `${rect.left}px`;
      overlay.style.top = `${rect.top}px`;
      overlay.style.width = `${rect.width}px`;
      overlay.style.height = `${rect.height}px`;
      overlay.style.borderRadius = window.getComputedStyle(target).borderRadius;

      const wave = document.createElement('span');
      wave.className = 'neusonic-ripple-wave';
      wave.style.left = `${x}px`;
      wave.style.top = `${y}px`;
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;

      overlay.appendChild(wave);
      document.body.appendChild(overlay);
      overlays.add(overlay);

      let removed = false;
      const cleanup = () => {
        if (removed) return;
        removed = true;
        overlays.delete(overlay);
        overlay.remove();
      };

      wave.addEventListener('animationend', cleanup, { once: true });
      setTimeout(cleanup, 260);
    };

    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
      overlays.forEach((overlay) => overlay.remove());
      overlays.clear();
    };
  }, []);

  return null;
};

export default GlobalRipple;
