import { forwardRef, useEffect, useState } from 'react';

const ord = (n) => {
  const v = n % 100;
  return n + ((v > 10 && v < 14) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
};

function useTogether(start) {
  const [t, setT] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    const startMs = new Date(start).getTime();
    const tick = () => {
      let diff = Math.max(0, Date.now() - startMs) / 1000;
      const d = Math.floor(diff / 86400); diff -= d * 86400;
      const h = Math.floor(diff / 3600); diff -= h * 3600;
      const m = Math.floor(diff / 60); const s = Math.floor(diff - m * 60);
      setT({ d, h, m, s });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [start]);
  return t;
}

const Finale = forwardRef(function Finale({ config, lit, onWish, loveRef, noGL }, ref) {
  const t = useTogether(config.start);
  return (
    <section id="finale" ref={ref} style={noGL ? { opacity: 1 } : undefined}>
      <h2>Happy {ord(config.age)} Birthday, {config.her}!</h2>
      <p>{config.finale.text}</p>
      <div id="cap">our time together so far</div>
      <div id="counter">
        <div><strong>{t.d.toLocaleString()}</strong><span>days</span></div>
        <div><strong>{t.h}</strong><span>hours</span></div>
        <div><strong>{t.m}</strong><span>minutes</span></div>
        <div><strong>{t.s}</strong><span>seconds</span></div>
      </div>
      <button id="love" ref={loveRef} type="button" data-ui onClick={(e) => { e.stopPropagation(); onWish(); }}>
        {lit ? 'Make a wish ✦' : 'Light them again ✦'}
      </button>
    </section>
  );
});

export default Finale;
