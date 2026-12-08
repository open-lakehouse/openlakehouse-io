import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const ScrollToTop = () => {
  const { key, pathname, hash } = useLocation();
  useEffect(() => {
    // Run after the new route has rendered and mobile navigation has closed.
    const frame = requestAnimationFrame(() => {
      let id = hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // A malformed fragment should not prevent the route from rendering.
      }
      const target = id ? document.getElementById(id) : null;
      if (target) target.scrollIntoView({ block: "start", behavior: "auto" });
      else window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [key, pathname, hash]);
  return null;
};
