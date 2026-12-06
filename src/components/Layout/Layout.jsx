import { useState, useEffect } from 'react';
import { useLocation, useOutlet, useNavigationType } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Header from '../Header/Header';
import BottomNav from '../BottomNav/BottomNav';
import MiniPlayer from '../MiniPlayer/MiniPlayer';
import Sidebar from '../Sidebar/Sidebar';
import DesktopMiniPlayer from '../DesktopMiniPlayer/DesktopMiniPlayer';
import AnimatedPage from '../AnimatedPage/AnimatedPage';
import {
  TAB_PATHS,
  PLAYER_PATHS,
  mainPageVariants,
  playerSheetVariants,
} from '../AnimatedPage/pageTransitions';

const Layout = () => {
  const [showNav, setShowNav] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const location = useLocation();
  const outlet = useOutlet();
  const navigationType = useNavigationType();

  const isFullPlayer = PLAYER_PATHS.includes(location.pathname);

  // Preserve the last non-player page so closing FullPlayer/Lyrics/Queue keeps scroll & state intact
  const [savedMain, setSavedMain] = useState(() =>
    isFullPlayer ? null : { pathname: location.pathname, element: outlet }
  );

  if (!isFullPlayer && savedMain?.pathname !== location.pathname) {
    setSavedMain({ pathname: location.pathname, element: outlet });
  }

  // Track direction and transition style for main pages (tabs vs detail/settings)
  const [navHistory, setNavHistory] = useState(() => ({
    pathname: isFullPlayer ? null : location.pathname,
    direction: 1,
    transitionKind: TAB_PATHS.includes(location.pathname) ? 'tab' : 'detail',
  }));

  if (!isFullPlayer && location.pathname !== navHistory.pathname) {
    const prev = navHistory.pathname;
    const next = location.pathname;
    const prevTab = prev ? TAB_PATHS.indexOf(prev) : -1;
    const nextTab = TAB_PATHS.indexOf(next);

    let direction = 1;
    let transitionKind = 'detail';

    if (prevTab !== -1 && nextTab !== -1) {
      transitionKind = 'tab';
      direction = nextTab >= prevTab ? 1 : -1;
    } else if (navigationType === 'POP') {
      direction = -1;
    } else if (prev && prev.startsWith('/settings') && next.startsWith('/settings')) {
      const prevDepth = prev.split('/').filter(Boolean).length;
      const nextDepth = next.split('/').filter(Boolean).length;
      direction = nextDepth >= prevDepth ? 1 : -1;
    } else if (nextTab !== -1 && prevTab === -1) {
      direction = -1;
    }

    setNavHistory({ pathname: next, direction, transitionKind });
    setShowNav(true);
    setLastScrollY(0);
  }

  // Track player sheet swaps (/player <-> /lyrics or /queue) so sheets stack smoothly
  const [sheetState, setSheetState] = useState(() => ({
    pathname: location.pathname,
    wasPlayer: isFullPlayer,
    isSheetSwap: false,
    isPop: false,
  }));

  if (location.pathname !== sheetState.pathname) {
    const nextIsPlayer = PLAYER_PATHS.includes(location.pathname);
    setSheetState({
      pathname: location.pathname,
      wasPlayer: nextIsPlayer,
      isSheetSwap: sheetState.wasPlayer && nextIsPlayer,
      isPop: navigationType === 'POP',
    });
  }

  // Reset scroll to top only when switching between different main pages
  useEffect(() => {
    if (!navHistory.pathname) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
    const desktopContainer = document.getElementById('main-scroll-container');
    if (desktopContainer) {
      desktopContainer.scrollTop = 0;
    }
  }, [navHistory.pathname]);

  useEffect(() => {
    const handleScroll = () => {
      if (isFullPlayer) return;
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        setShowNav(false);
      } else {
        setShowNav(true);
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY, isFullPlayer]);

  const activeMainKey = isFullPlayer ? savedMain?.pathname : location.pathname;
  const activeMainElement = isFullPlayer ? savedMain?.element : outlet;
  const mainCustom = {
    direction: navHistory.direction,
    transitionKind: navHistory.transitionKind,
  };
  const sheetCustom = {
    isPop: sheetState.isPop,
    isSheetSwap: sheetState.isSheetSwap,
  };
  const sheetZIndex = sheetState.isSheetSwap ? (sheetState.isPop ? 60 : 63) : 61;

  return (
    <div className="md:flex md:h-screen md:overflow-hidden text-white relative min-h-screen z-0">
      <Sidebar />

      <div
        id="main-scroll-container"
        aria-hidden={isFullPlayer}
        className="md:flex-1 md:flex md:flex-col md:h-full md:overflow-y-auto md:overflow-x-hidden relative"
      >
        <Header isVisible={showNav} />

        {/* Main Content Area */}
        <main className="pt-32 pb-48 md:pt-32 md:pb-8 px-4 md:px-8 max-w-7xl mx-auto w-full relative overflow-x-hidden">
          <AnimatePresence mode="popLayout" initial={false} custom={mainCustom}>
            {activeMainElement && activeMainKey && (
              <AnimatedPage
                key={activeMainKey}
                variants={mainPageVariants}
                custom={mainCustom}
                className="w-full"
              >
                {activeMainElement}
              </AnimatedPage>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Elements */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex flex-col">
        <MiniPlayer />
        <div className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${showNav ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="overflow-hidden min-h-0">
            <BottomNav />
          </div>
        </div>
      </div>

      {/* Desktop Mini Player */}
      <DesktopMiniPlayer />

      {/* Full-Screen Player / Lyrics / Queue Overlay Sheets */}
      <AnimatePresence initial={true} custom={sheetCustom}>
        {isFullPlayer && outlet && (
          <AnimatedPage
            key={location.pathname}
            variants={playerSheetVariants}
            custom={sheetCustom}
            style={{ zIndex: sheetZIndex }}
            className="fixed inset-0 overflow-hidden overscroll-contain"
          >
            {outlet}
          </AnimatedPage>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Layout;
