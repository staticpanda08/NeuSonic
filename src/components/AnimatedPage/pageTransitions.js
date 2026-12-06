export const TAB_PATHS = ['/', '/search', '/library'];
export const PLAYER_PATHS = ['/player', '/lyrics', '/queue'];

export const mainPageVariants = {
  initial: ({ direction = 1, transitionKind = 'detail' } = {}) => ({
    opacity: 0,
    x: transitionKind === 'tab' ? direction * 48 : direction * 72,
  }),
  animate: {
    opacity: 1,
    x: 0,
    transition: {
      type: 'spring',
      stiffness: 380,
      damping: 32,
      mass: 0.85,
    },
  },
  exit: ({ direction = 1, transitionKind = 'detail' } = {}) => ({
    opacity: 0,
    x: transitionKind === 'tab' ? -direction * 48 : -direction * 56,
    transition: {
      duration: 0.18,
      ease: [0.32, 0.72, 0, 1],
    },
  }),
};

export const playerSheetVariants = {
  initial: ({ isPop = false, isSheetSwap = false } = {}) => {
    if (isSheetSwap && isPop) {
      return { y: 0, opacity: 0.85, scale: 0.985 };
    }
    return { y: '100%', opacity: 1, scale: 1 };
  },
  animate: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 360,
      damping: 34,
      mass: 0.9,
    },
  },
  exit: ({ isPop = false, isSheetSwap = false } = {}) => {
    if (isSheetSwap && !isPop) {
      return {
        y: 0,
        opacity: 0.65,
        scale: 0.985,
        transition: {
          duration: 0.22,
          ease: [0.32, 0.72, 0, 1],
        },
      };
    }
    return {
      y: '100%',
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.22,
        ease: [0.32, 0.72, 0, 1],
      },
    };
  },
};
