import { useEffect, useRef } from 'react';

/* Tap-a-glowing-object secret, and the "make a wish" message. */
export function Secret({ secret, onClose }) {
  const last = useRef(secret);
  if (secret) last.current = secret;           // keep the text while it fades out
  const s = last.current || { tag: '', title: '', text: '' };
  return (
    <div id="secret" role="dialog" aria-modal="true" className={(secret ? 'open ' : '') + (s.wish ? 'wish' : '')} data-ui>
      <div className="tag">{s.tag}</div>
      <h3>{s.title}</h3>
      <p>{s.text}</p>
      <button type="button" onClick={(e) => { e.stopPropagation(); onClose(); }}>close</button>
    </div>
  );
}

/* Polaroid enlarged like a print on a table. */
export function Lightbox({ photo, onClose }) {
  const last = useRef(photo);
  if (photo) last.current = photo;
  const p = last.current || { src: '', caption: '' };
  return (
    <div id="lightbox" role="dialog" aria-modal="true" className={photo ? 'open' : ''} data-ui onClick={onClose}>
      <figure>
        {p.src && <img src={p.src} alt={p.caption} />}
        <figcaption>{p.caption}</figcaption>
      </figure>
    </div>
  );
}

export function useEscape(handler) {
  useEffect(() => {
    const f = (e) => { if (e.key === 'Escape') handler(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [handler]);
}
