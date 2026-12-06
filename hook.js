// Runs in the page's own world, before the page's scripts. Many players
// (Spotify, SoundCloud, web radios) create their audio element in script and
// never put it in the document, so the engine could not find it. This tells
// the engine about every element the page starts playing.
(() => {
  const refs = [];
  const seen = new WeakSet();
  // An event's relatedTarget is the one way to hand an element to the engine,
  // which lives in the extension's separate world.
  const announce = (el) => document.dispatchEvent(new MouseEvent('vibe-eq-media', { relatedTarget: el }));
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try {
      if (!seen.has(this)) { seen.add(this); refs.push(new WeakRef(this)); }
      announce(this);
    } catch (e) {}
    return play.apply(this, arguments);
  };
  // The engine loads after the page; it asks for what it missed.
  document.addEventListener('vibe-eq-ping', () => {
    for (const r of refs) { const el = r.deref(); if (el) announce(el); }
  });
})();
