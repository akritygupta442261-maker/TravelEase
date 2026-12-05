import { useState } from 'react';

export default function EditorialImage({ src, alt, className = '', wrapperClassName = '', eager = false }) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-ocean-900/15 ${wrapperClassName}`}>
      {!loaded && !errored && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-sand-200 via-ivory-200 to-sand-100"
        />
      )}
      {errored ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-ocean-950 via-ocean-900 to-ocean-800 p-6 text-center text-ivory-100">
          <span className="font-editorial text-lg italic text-gold-300">TravelEase</span>
          <span className="mt-1 text-xs uppercase tracking-[0.2em] text-ivory-200/70">{alt}</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={`h-full w-full object-cover transition-all duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
        />
      )}
    </div>
  );
}
