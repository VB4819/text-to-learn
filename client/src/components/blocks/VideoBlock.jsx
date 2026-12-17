import { useEffect, useState } from 'react';
import { CirclePlay, ExternalLink } from 'lucide-react';
import { useApi } from '../../hooks/useApi';

/**
 * Takes an AI-written search query, asks our backend (/api/youtube) for the
 * best embeddable match and shows it. Falls back to a YouTube search link
 * if the API key isn't configured or the quota is used up.
 */
export default function VideoBlock({ query }) {
  const api = useApi();
  const [state, setState] = useState({ loading: true, video: null });
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

  useEffect(() => {
    let cancelled = false;
    setState({ loading: true, video: null });
    api
      .searchYoutube(query)
      .then(({ video }) => !cancelled && setState({ loading: false, video }))
      .catch(() => !cancelled && setState({ loading: false, video: null }));
    return () => {
      cancelled = true;
    };
  }, [api, query]);

  return (
    <figure className="my-6">
      <div className="aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
        {state.loading ? (
          <div className="size-full animate-pulse" />
        ) : state.video ? (
          <iframe
            src={state.video.embedUrl}
            title={state.video.title}
            className="size-full"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <a
            href={searchUrl}
            target="_blank"
            rel="noreferrer"
            className="flex size-full flex-col items-center justify-center gap-2 text-slate-600 hover:text-indigo-600 dark:text-slate-300"
          >
            <CirclePlay className="size-10" />
            <span className="text-sm font-medium">Find a video on YouTube</span>
          </a>
        )}
      </div>
      <figcaption className="mt-2 flex items-center gap-1 text-xs text-slate-500">
        {state.video ? (
          <>
            {state.video.title} · {state.video.channel}
          </>
        ) : (
          <>
            Suggested search: “{query}”
            <a href={searchUrl} target="_blank" rel="noreferrer" aria-label="Open YouTube search">
              <ExternalLink className="size-3" />
            </a>
          </>
        )}
      </figcaption>
    </figure>
  );
}
