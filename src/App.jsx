import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from './config.js';
import { createScene } from './scene/createScene.js';
import Door from './components/Door.jsx';
import Hero from './components/Hero.jsx';
import Cards from './components/Cards.jsx';
import Finale from './components/Finale.jsx';
import { Secret, Lightbox, useEscape } from './components/Popups.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const heroRef = useRef(null);
  const finaleRef = useRef(null);
  const barRef = useRef(null);
  const musicRef = useRef(null);
  const loveRef = useRef(null);
  const cardRefs = useRef([]);
  const ctrl = useRef(null);
  const timers = useRef([]);

  const [phase, setPhase] = useState('idle');   // door: idle -> open -> enter -> done
  const [noGL, setNoGL] = useState(false);      // no WebGL: show a simple readable page instead
  const [secret, setSecret] = useState(null);   // {tag,title,text,wish}
  const [photo, setPhoto] = useState(null);     // {src,caption}
  const [songOn, setSongOn] = useState(false);
  const [lit, setLit] = useState(true);         // candles lit?

  // the 3D scene needs to know synchronously whether the popup is open
  const secretOpen = useRef(false);
  secretOpen.current = !!secret;

  useEffect(() => { document.title = `${CONFIG.her} & ${CONFIG.me} · Our Story`; }, []);

  useEffect(() => {
    const scene = createScene({
      canvas: canvasRef.current,
      config: CONFIG,
      dom: {
        hero: heroRef.current, finale: finaleRef.current, bar: barRef.current,
        music: musicRef.current, love: loveRef.current, cards: cardRefs.current,
      },
      ui: {
        onSecret: (i) => {
          const m = CONFIG.milestones[i];
          setSecret({ tag: 'a little secret', title: m.title, text: m.secret, wish: false });
        },
        onPhoto: setPhoto,
        onWish: setLit,
        onWishPopup: () => setSecret({ tag: 'your wish ✦', title: '', text: CONFIG.finale.wishLine, wish: true }),
        onSong: setSongOn,
        onFlight: () => document.body.classList.add('hero-go'),
        isSecretOpen: () => secretOpen.current,
        closeSecret: () => setSecret(null),
      },
    });
    if (!scene) { setNoGL(true); return undefined; }
    ctrl.current = scene;
    return () => { scene.dispose(); ctrl.current = null; };
  }, []);

  // scroll stays locked until the door has opened
  useEffect(() => {
    document.documentElement.classList.toggle('locked', phase !== 'done' && !noGL);
    document.body.classList.toggle('nogl', noGL);
  }, [phase, noGL]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const openDoor = useCallback(() => {
    if (phase !== 'idle') return;
    if (ctrl.current) ctrl.current.initAudio();   // the tap unlocks sound for the birthday song
    setPhase('open');
    const t = (fn, ms) => timers.current.push(setTimeout(fn, ms));
    t(() => setPhase('enter'), 1000);
    t(() => ctrl.current && ctrl.current.startFlight(), 1800);
    t(() => { setPhase('done'); window.scrollTo(0, 0); }, 2900);
  }, [phase]);

  const closeAll = useCallback(() => { setSecret(null); setPhoto(null); }, []);
  useEscape(closeAll);

  const wish = () => ctrl.current && ctrl.current.wish();

  return (
    <>
      <canvas id="gl" ref={canvasRef} />
      {!noGL && <Door phase={phase} to={CONFIG.her} onOpen={openDoor} />}
      <div id="bar" ref={barRef} />

      <Hero ref={heroRef} her={CONFIG.her} me={CONFIG.me} intro={CONFIG.intro} />
      <Cards milestones={CONFIG.milestones} cardRefs={cardRefs} />
      <Finale ref={finaleRef} config={CONFIG} lit={lit} onWish={wish} loveRef={loveRef} noGL={noGL} />

      <button
        id="music" ref={musicRef} type="button" data-ui
        onClick={(e) => { e.stopPropagation(); ctrl.current && ctrl.current.toggleSong(); }}
      >
        {songOn ? '♪ mute' : '♪ play song'}
      </button>

      <Lightbox photo={photo} onClose={() => setPhoto(null)} />
      <Secret secret={secret} onClose={() => setSecret(null)} />

      <div id="spacer" />
    </>
  );
}
