/* The opening: a glowing little door. Tap it and it swings open onto the universe. */
export default function Door({ phase, to, onOpen }) {
  if (phase === 'done') return null;
  const cls = phase === 'open' ? 'open' : phase === 'enter' ? 'open enter' : '';
  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); }
  };
  return (
    <div id="intro" className={cls} data-ui onClick={onOpen}>
      <div id="introBg" />
      <div id="envStage">
        <div id="envZoom">
          <div id="env" role="button" tabIndex={0} aria-label="Open the door" onKeyDown={onKey}>
            <div className="d-frame" />
            <div className="d-spill" />
            <div className="d-light" />
            <div className="d-leaf">
              <div className="d-face d-front">
                <div className="d-to">for {to}</div>
                <div className="d-knob" />
              </div>
              <div className="d-face d-back" />
            </div>
          </div>
        </div>
        <div className="env-hint">tap the door</div>
      </div>
    </div>
  );
}
