import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";

type Props = {
  /** Accessible name of the iframe, e.g. "<show> on Spotify". */
  title: string;
  embedUrl: string;
  openUrl: string;
  art?: string;
  subtitle?: string;
  /** Spotify's show player is 352px tall. */
  height?: number;
};

/**
 * Spotify's player is only requested after the reader clicks Listen. If
 * open.spotify.com is blocked, the poster and link stay usable instead of
 * leaving an empty box. Styled for a dark surface.
 */
export const SpotifyEmbed = ({ title, embedUrl, openUrl, art, subtitle, height = 352 }: Props) => {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="flex flex-col gap-3">
        <iframe
          src={embedUrl}
          title={title}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          style={{ height }}
          className="w-full rounded-2xl border-0 bg-white/5 shadow-card ring-1 ring-white/10"
        />
        <p className="text-sm text-white/70">
          Player not loading?{" "}
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-white underline-offset-4 hover:underline"
          >
            Open the show on Spotify <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </p>
      </div>
    );
  }

  return (
    <div
      style={{ height }}
      className="flex flex-col items-center justify-center gap-5 rounded-2xl bg-white/5 p-6 text-center shadow-card ring-1 ring-white/10"
    >
      {art && <img src={art} alt="" loading="lazy" className="h-36 w-36 rounded-xl object-cover shadow-card" />}
      <div>
        <p className="font-semibold text-white">{title}</p>
        {subtitle && <p className="mt-1 text-sm text-white/70">{subtitle}</p>}
      </div>
      <button
        type="button"
        onClick={() => setPlaying(true)}
        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-green-700 shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy-800"
      >
        <Play aria-hidden="true" className="h-4 w-4" fill="currentColor" /> Listen on Spotify
      </button>
    </div>
  );
};
