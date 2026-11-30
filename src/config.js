/* =====================================================================
   EDIT ME - everything personal lives in this file.
   To change a photo, replace the file in src/assets/photos/ (keep the name)
   or point a photo below at a new import.
   ===================================================================== */
import photo1 from './assets/photos/photo-1.jpg';
import photo2 from './assets/photos/photo-2.jpg';
import photo3 from './assets/photos/photo-3.jpg';
import photo4 from './assets/photos/photo-4.jpg';
import photo5 from './assets/photos/photo-5.jpg';
import photo6 from './assets/photos/photo-6.jpg';

export const CONFIG = {
  her: 'Rima',
  me: 'Me',
  age: 23,
  start: '2026-09-18T00:00:00', // the day it all began (drives the counter)
  intro: 'Scroll to fly through our story. Tap the photos and glowing things.',

  // shape is one of: orbs | ring | plane | house | star | heart
  milestones: [
    {
      date: 'Chapter one',
      title: 'The day our orbits crossed',
      shape: 'orbs',
      text: 'Two strangers, one ordinary day, and suddenly everything tilted. Add where you were, what she wore, the first thing you said.',
      secret: 'She laughed at something small, and I quietly decided I wanted to hear that sound for the rest of my life.',
    },
    {
      date: 'Chapter two',
      title: 'Our first date',
      shape: 'ring',
      text: 'Butterflies, awkward small talk, and somehow the most perfect evening. Two rings that linked and never came apart.',
      secret: 'I replayed every second of that night on the way home. I still do.',
    },
    {
      date: 'Chapter three',
      title: 'Our first adventure',
      shape: 'plane',
      text: 'Boarding passes, a playlist for the road, and a whole new place that became ours. Wherever we went, home came with us.',
      secret: 'Somewhere on that trip I realised the best part of every place was you.',
    },
    {
      date: 'Chapter four',
      title: 'Our little home',
      shape: 'house',
      text: 'A place with your things next to my things, warm lights, and a kind of quiet that only feels like this with you.',
      secret: 'Home was never really a place. It turned out to be a person.',
    },
    {
      date: 'Chapter five',
      title: 'Our inside joke',
      shape: 'star',
      text: 'Every galaxy has one star that only two people understand. Put the joke, the nickname or the phrase right here.',
      secret: 'No one else will ever get it, and that’s exactly why it’s perfect.',
    },
    {
      date: 'Chapter six',
      title: 'The day I knew',
      shape: 'heart',
      text: 'The moment I stopped saying “maybe” and started saying “forever”. Write what it felt like in your own words.',
      secret: 'I love you. Not in a big, loud way. In a every-single-ordinary-day way.',
    },
  ],

  // Polaroids floating along the path. Leave src as '' for a placeholder.
  photos: [
    { src: photo1, caption: 'our first photo' },
    { src: photo2, caption: 'that silly day' },
    { src: photo3, caption: 'my favourite smile' },
    { src: photo4, caption: 'the dangerous trip' },
    { src: photo5, caption: 'the food never stood a chance' },
    { src: photo6, caption: 'just us' },
  ],

  finale: {
    text: 'Another year of you is the best gift the universe ever gave me. Make a wish, my love.',
    wishLine: 'I know that I’m your wish :)',
  },
};
