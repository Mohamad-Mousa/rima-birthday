/* One glass card per chapter. Opacity/position are driven by the 3D scene every frame via the refs. */
export default function Cards({ milestones, cardRefs }) {
  return (
    <div id="cards">
      {milestones.map((m, i) => (
        <article
          key={i}
          ref={(el) => { cardRefs.current[i] = el; }}
          className={'card ' + (i % 2 === 0 ? 'left' : 'right')}
        >
          <div className="num">{String(i + 1).padStart(2, '0')}</div>
          <div className="date">{m.date}</div>
          <h2>{m.title}</h2>
          <p>{m.text}</p>
          <div className="hint"><b>{'✦'}</b> tap the glowing object</div>
        </article>
      ))}
    </div>
  );
}
