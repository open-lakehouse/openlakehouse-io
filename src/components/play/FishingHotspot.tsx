import { Link } from "react-router-dom";

// Mirrors the hero's artwork group so the hotspot lands on the dock. Keep these
// classes in step with that group in Hero.tsx if the hero layout changes; the
// group itself is aria-hidden, so the link lives outside it.
const ARTWORK_GROUP_CLASSES =
  "pointer-events-none absolute right-0 bottom-0 aspect-[1024/951] h-[81.2%] max-h-[609px] w-auto translate-x-0 min-[500px]:bottom-auto min-[500px]:top-1/2 min-[500px]:h-[101.5%] min-[500px]:translate-x-[10%] min-[500px]:-translate-y-1/2 sm:translate-x-0";

export const FishingHotspot = ({ ready }: { ready: boolean }) => (
  <div className={ARTWORK_GROUP_CLASSES} style={{ zIndex: 8, opacity: ready ? 1 : 0 }}>
    <Link
      to="/play"
      aria-label="Go fishing: play the dock mini-game"
      title="Go fishing"
      className="pointer-events-auto absolute rounded-sm transition-transform hover:scale-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
      style={{ left: "30%", top: "78%", width: "6%", aspectRatio: "1" }}
    >
      <svg viewBox="0 0 8 8" className="h-full w-full" shapeRendering="crispEdges" aria-hidden="true" style={{ imageRendering: "pixelated" }}>
        <rect x="6" y="0" width="1" height="4" className="fill-navy-100" />
        <rect x="5" y="3" width="2" height="1" className="fill-navy-100" />
        <rect x="2" y="4" width="3" height="3" className="fill-yellow-400" />
        <rect x="2" y="7" width="3" height="1" className="fill-navy-100" />
      </svg>
    </Link>
  </div>
);
