import { forwardRef } from 'react';

const Letters = ({ text, offset }) =>
  [...text].map((ch, i) => (
    <span key={i} className="hl" style={{ '--i': offset + i }}>{ch}</span>
  ));

const Hero = forwardRef(function Hero({ her, me, intro }, ref) {
  return (
    <section id="hero" ref={ref}>
      <div className="kicker">a little universe for</div>
      <h1>
        <span><Letters text={her} offset={0} /></span>
        <span className="amp hl" style={{ '--i': her.length }}>&amp;</span>
        <span><Letters text={me} offset={her.length + 1} /></span>
      </h1>
      <div className="sub">{intro}</div>
      <div className="cue"><span>scroll</span><i /></div>
    </section>
  );
});

export default Hero;
