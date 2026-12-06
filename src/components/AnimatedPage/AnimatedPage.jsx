import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { mainPageVariants } from './pageTransitions';

const AnimatedPage = forwardRef(({ children, className = '', variants = mainPageVariants, custom, style }, ref) => {
  return (
    <motion.div
      ref={ref}
      custom={custom}
      variants={variants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={style}
      className={className}
    >
      {children}
    </motion.div>
  );
});

AnimatedPage.displayName = 'AnimatedPage';

export default AnimatedPage;
