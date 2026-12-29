import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { scrollToHashTarget, scrollWindowToTop } from '../../lib/scroll';

/** Reset scroll on route changes, still honor hash targets, and leave back/forward alone. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        scrollToHashTarget(hash);
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (navigationType === 'POP') return;
    scrollWindowToTop();
  }, [pathname, hash, navigationType]);

  return null;
}
