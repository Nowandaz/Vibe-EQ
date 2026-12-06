const LABELS = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
const FLAT = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const DEFAULTS = {
  enabled: true,
  gains: FLAT,
  preamp: 0,
  bass: 0,
  reverb: 0,
  echo: 0,
  spin: false,
  spinRate: 0.15,
  speed: 1,
  mid: 1,
  side: 1,
  drive: 0,
  crackle: 0,
  vocalCut: false,
  wobble: 0,
  phantom: 0,
  crossfeed: 0,
  squash: 0,
  place: { on: false, mode: 'mix', a: 0, b: 270, muteA: false, muteB: false, r: [0, 180, 300, 60, 150], rm: [false, false, false, false, false] },
  spinKeep: false, // 8D was switched on by hand, so it stays on across presets
  smart: false,
  preset: 'flat',
};

// gains are dB for 32 Hz .. 16 kHz. Anything left out falls back to DEFAULTS.
// Other fields: preamp (dB), bass (0-100 boost of the 40-120 Hz range, the
// one that is felt), reverb and echo (0-100), speed (pitch follows),
// spin + spinRate (8D laps per second), mid / side (centre level / width),
// drive (0-1 distortion), crackle (0-1 vinyl noise), smart (self-adjusting EQ),
// vocalCut (instrumental mode), wobble (0-1 tape wow and flutter), phantom
// (0-1 bass harmonics), crossfeed (0-1), squash (0-1 leveller), tip (tooltip).
const PRESETS = [
  // Tone
  { id: 'smart', tab: 'Tone', name: 'Smart', gains: FLAT, smart: true, preamp: -2, tip: 'Listens to the song and balances it as it plays' },
  { id: 'flat', tab: 'Tone', name: 'Flat', gains: FLAT },
  { id: 'bass', tab: 'Tone', name: 'Bass Boost', gains: [2, 2, 1, 0, 0, 0, 0, 0, 0, 0], preamp: -1, bass: 60 },
  { id: 'sub', tab: 'Tone', name: 'Sub Rumble', gains: [6, 3, 0, 0, -1, 0, 0, 0, 0, 0], preamp: -2, bass: 85 },
  { id: 'phantom', tab: 'Tone', name: 'Phantom Bass', gains: [0, 2, 3, 1, 0, 0, 0, 0, 0, 0], preamp: -2, phantom: 1, tip: 'Adds bass harmonics so phone and laptop speakers seem to reach deeper', bass: 30 },
  { id: 'punch', tab: 'Tone', name: 'Punch', gains: [2, 2, 1, 0, -1, 0, 1, 2, 3, 3], preamp: -2, squash: 0.35, tip: 'Tighter, denser and louder', bass: 35 },
  { id: 'level', tab: 'Tone', name: 'Leveler', gains: FLAT, squash: 0.6, tip: 'Evens out loud and quiet parts' },
  { id: 'vocal', tab: 'Tone', name: 'Vocal', gains: [-3, -2, -1, 1, 3, 5, 5, 3, 1, 0], preamp: -2 },
  { id: 'warm', tab: 'Tone', name: 'Warm', gains: [3, 3, 3, 2, 1, 0, -1, -2, -3, -4], preamp: -1 },
  { id: 'bright', tab: 'Tone', name: 'Bright', gains: [-1, -1, 0, 0, 0, 1, 2, 4, 5, 6], preamp: -3 },
  { id: 'air', tab: 'Tone', name: 'Air', gains: [0, 0, 0, 0, 0, 0, 1, 2, 4, 7], preamp: -3 },
  { id: 'loud', tab: 'Tone', name: 'Loudness', gains: [2, 2, 1, 0, -1, -1, 0, 2, 4, 5], preamp: -2, bass: 40 },
  { id: 'phones', tab: 'Tone', name: 'Headphones', gains: [1, 1, 0, 0, -1, 0, 1, 2, 3, 3], preamp: -2, bass: 30 },
  { id: 'laptop', tab: 'Tone', name: 'Small Speakers', gains: [-6, -2, 4, 5, 2, 0, 1, 3, 3, 2], preamp: -3 },
  { id: 'night', tab: 'Tone', name: 'Night Mode', gains: [-6, -4, -2, 0, 1, 2, 2, 1, -1, -3], squash: 0.8, tip: 'Less bass and no sudden loud parts, for quiet listening' },
  { id: 'deepbass', tab: 'Tone', name: 'Deep Bass', gains: [4, 2, 0, 0, 0, 0, 0, 0, 0, 0], bass: 100, preamp: -2, tip: 'As much clean bass as the bass stage gives' },
  { id: 'vshape', tab: 'Tone', name: 'Bass + Treble', gains: [2, 2, 0, -1, -2, -2, 0, 3, 5, 6], bass: 55, preamp: -2 },
  { id: 'clarity', tab: 'Tone', name: 'Clarity', gains: [-2, -1, -1, -2, -1, 1, 3, 4, 3, 2], preamp: -2, tip: 'Clears the muddy low mids so details stand out' },
  { id: 'podcast', tab: 'Tone', name: 'Podcast', gains: [-8, -4, -1, 1, 2, 3, 4, 3, 0, -2], squash: 0.7, side: 0.6, tip: 'Clear, even voices for talk and lectures' },
  { id: 'mellow', tab: 'Tone', name: 'Mellow', gains: [2, 2, 2, 1, 0, -1, -2, -3, -4, -5], bass: 20, crossfeed: 0.5 },
  // Genre
  { id: 'hiphop', tab: 'Genre', name: 'Hip-Hop', gains: [3, 2, 1, 0, -1, -1, 1, 2, 3, 3], preamp: -2, bass: 60 },
  { id: 'afro', tab: 'Genre', name: 'Afrobeats', gains: [2, 2, 1, 0, 0, 1, 2, 3, 3, 2], preamp: -2, bass: 45 },
  { id: 'piano', tab: 'Genre', name: 'Amapiano', gains: [4, 2, 1, 0, -2, 0, 1, 2, 3, 3], preamp: -2, bass: 70 },
  { id: 'genge', tab: 'Genre', name: 'Gengetone', gains: [3, 2, 1, 0, -1, 1, 3, 3, 2, 2], preamp: -2, bass: 55 },
  { id: 'gospel', tab: 'Genre', name: 'Gospel', gains: [3, 3, 2, 1, 1, 3, 4, 3, 2, 2], reverb: 12, preamp: -3 },
  { id: 'reggae', tab: 'Genre', name: 'Reggae', gains: [2, 2, 1, 0, -2, 0, 1, 2, 2, 1], preamp: -2, bass: 50 },
  { id: 'pop', tab: 'Genre', name: 'Pop', gains: [-1, 1, 3, 4, 2, 0, 1, 2, 3, 3], preamp: -2 },
  { id: 'rnb', tab: 'Genre', name: 'R&B', gains: [2, 2, 1, 0, -1, 1, 2, 2, 3, 2], preamp: -2, bass: 40 },
  { id: 'rock', tab: 'Genre', name: 'Rock', gains: [2, 2, 1, -1, -2, 0, 2, 4, 5, 5], preamp: -3, bass: 30 },
  { id: 'edm', tab: 'Genre', name: 'Electronic', gains: [3, 2, 1, 0, -2, 0, 1, 3, 5, 6], preamp: -2, bass: 55 },
  { id: 'jazz', tab: 'Genre', name: 'Jazz', gains: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3], preamp: -2 },
  { id: 'classical', tab: 'Genre', name: 'Classical', gains: [3, 2, 1, 0, 0, 0, -1, 1, 2, 3], preamp: -2 },
  { id: 'drill', tab: 'Genre', name: 'Drill', gains: [5, 2, 0, -1, -2, 0, 1, 3, 5, 5], bass: 75, preamp: -2, tip: 'Sliding sub bass under crisp hi-hats' },
  { id: 'trap', tab: 'Genre', name: 'Trap', gains: [4, 2, 0, 0, -2, -1, 1, 3, 4, 5], bass: 70, preamp: -2 },
  { id: 'phonk', tab: 'Genre', name: 'Phonk', gains: [4, 3, 1, 0, -1, 1, 2, 2, 1, 0], bass: 80, drive: 0.3, squash: 0.4, preamp: -3, tip: 'Distorted, pounding bass' },
  { id: 'bongo', tab: 'Genre', name: 'Bongo Flava', gains: [2, 2, 1, 0, 0, 2, 3, 3, 3, 2], bass: 45, preamp: -2 },
  { id: 'rhumba', tab: 'Genre', name: 'Rhumba', gains: [1, 2, 2, 1, 0, 1, 3, 4, 3, 2], bass: 25, reverb: 8, preamp: -2, tip: 'Round bass and ringing guitars' },
  { id: 'dancehall', tab: 'Genre', name: 'Dancehall', gains: [3, 2, 1, 0, -1, 0, 2, 3, 3, 2], bass: 60, preamp: -2 },
  { id: 'house', tab: 'Genre', name: 'House', gains: [3, 2, 0, 0, -1, 0, 1, 2, 4, 4], bass: 55, squash: 0.25, preamp: -2 },
  { id: 'acoustic', tab: 'Genre', name: 'Acoustic', gains: [0, 1, 2, 2, 1, 1, 2, 3, 3, 2], preamp: -2 },
  { id: 'metal', tab: 'Genre', name: 'Metal', gains: [3, 3, 1, -2, -4, -2, 2, 5, 5, 4], bass: 30, preamp: -3 },
  // Mood
  { id: 'slowed', tab: 'Mood', name: 'Slowed Reverb', gains: [2, 2, 1, 1, 0, 0, -1, -2, -3, -4], preamp: -2, reverb: 45, speed: 0.85, bass: 40 },
  { id: 'nightcore', tab: 'Mood', name: 'Nightcore', gains: [0, 0, 0, 0, 0, 1, 2, 3, 4, 4], preamp: -2, speed: 1.25 },
  { id: 'spedup', tab: 'Mood', name: 'Sped Up', gains: [1, 1, 0, 0, 0, 0, 1, 2, 2, 2], preamp: -1, speed: 1.15 },
  { id: 'daycore', tab: 'Mood', name: 'Daycore', gains: [3, 3, 2, 1, 0, 0, 0, -1, -1, -2], preamp: -2, speed: 0.8 },
  { id: 'vapor', tab: 'Mood', name: 'Vaporwave', gains: [4, 4, 3, 1, 0, -1, -2, -3, -5, -7], preamp: -2, speed: 0.8, reverb: 40, crackle: 0.2, side: 1.3, wobble: 0.35 },
  { id: '3am', tab: 'Mood', name: '3 AM', gains: [2, 2, 1, 0, -1, -2, -3, -5, -7, -9], preamp: -2, speed: 0.92, reverb: 35, side: 1.3, bass: 35 },
  { id: 'dreamy', tab: 'Mood', name: 'Dreamy', gains: [1, 1, 0, -1, -1, 0, 2, 3, 4, 5], preamp: -3, reverb: 60, echo: 15, side: 1.5 },
  { id: 'lofi', tab: 'Mood', name: 'Lo-Fi Tape', gains: [3, 3, 2, 1, 0, -1, -3, -6, -10, -12], reverb: 15, crackle: 0.35, side: 0.8, wobble: 0.4 },
  { id: 'cassette', tab: 'Mood', name: 'Cassette', gains: [2, 3, 2, 1, 0, 0, -1, -3, -6, -10], wobble: 0.6, drive: 0.12, crackle: 0.12, squash: 0.3, tip: 'Tape hiss, soft saturation and a drifting pitch' },
  { id: 'vinyl', tab: 'Mood', name: 'Vinyl', gains: [3, 3, 2, 1, 0, 0, -1, -2, -4, -7], preamp: -1, crackle: 0.7 },
  { id: 'warped', tab: 'Mood', name: 'Warped Vinyl', gains: [3, 3, 2, 1, 0, 0, -1, -2, -4, -7], preamp: -1, crackle: 0.7, wobble: 1 },
  { id: 'underwater', tab: 'Mood', name: 'Underwater', gains: [6, 5, 3, 0, -6, -12, -12, -12, -12, -12], preamp: -2, reverb: 35, speed: 0.95 },
  { id: 'chipmunk', tab: 'Mood', name: 'Chipmunk', gains: FLAT, speed: 1.45 },
  { id: 'deep', tab: 'Mood', name: 'Deep Voice', gains: [3, 3, 2, 0, 0, 0, 0, 0, 0, 0], preamp: -2, speed: 0.72 },
  { id: 'gym', tab: 'Mood', name: 'Gym', gains: [2, 2, 0, 0, -1, 0, 2, 3, 4, 4], bass: 65, squash: 0.5, speed: 1.05, preamp: -2, tip: 'Louder, heavier and slightly faster' },
  { id: 'nightdrive', tab: 'Mood', name: 'Night Drive', gains: [2, 2, 1, 0, -1, -1, 0, 1, 1, 0], bass: 50, reverb: 22, side: 1.4, speed: 0.96 },
  { id: 'rainy', tab: 'Mood', name: 'Rainy Window', gains: [2, 2, 2, 1, 0, -2, -4, -6, -8, -10], bass: 20, reverb: 30, crackle: 0.45, speed: 0.95, tip: 'Muffled and soft, with a patter over the top' },
  { id: 'focus', tab: 'Mood', name: 'Focus', gains: [0, 0, 0, 0, -1, -2, -3, -4, -5, -6], squash: 0.6, side: 0.7, crossfeed: 0.6, tip: 'Soft and steady so the music stays in the background' },
  { id: 'sleep', tab: 'Mood', name: 'Sleep', gains: [1, 1, 1, 0, -2, -4, -6, -8, -10, -12], preamp: -3, squash: 0.8, reverb: 25, speed: 0.92 },
  { id: 'fever', tab: 'Mood', name: 'Fever Dream', gains: [2, 2, 1, 0, 0, 0, 1, 2, 2, 1], bass: 30, wobble: 0.8, reverb: 55, echo: 25, speed: 0.88, side: 1.6 },
  { id: 'lullaby', tab: 'Mood', name: 'Lullaby', gains: [1, 2, 2, 1, 0, -1, -3, -5, -8, -11], preamp: -3, speed: 0.9, reverb: 35, squash: 0.6, side: 0.8, crossfeed: 0.5, wobble: 0.15, tip: 'Slow, soft and warm, like a music box in the next room' },
  // Space
  { id: '8d', tab: 'Space', name: '8D', gains: [3, 2, 1, 0, 0, 0, 1, 2, 3, 3], preamp: -2, reverb: 20, spin: true, tip: 'The music circles your head. Use headphones' },
  { id: 'orbit', tab: 'Space', name: 'Slow Orbit', gains: [2, 2, 1, 0, 0, 0, 0, 1, 1, 1], preamp: -2, reverb: 30, spin: true, spinRate: 0.06 },
  { id: 'vortex', tab: 'Space', name: 'Vortex', gains: [2, 2, 1, 0, 0, 0, 1, 2, 2, 2], preamp: -2, reverb: 15, spin: true, spinRate: 0.45 },
  { id: 'wide', tab: 'Space', name: 'Wide Stereo', gains: [2, 1, 0, 0, 0, 0, 0, 1, 2, 2], preamp: -3, side: 1.8, mid: 0.9 },
  { id: 'monitors', tab: 'Space', name: 'Studio Monitors', gains: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0], crossfeed: 1, tip: 'Headphones only: blends the ears slightly so it sounds like speakers in front of you' },
  { id: 'mono', tab: 'Space', name: 'Mono', gains: FLAT, side: 0 },
  { id: 'stage', tab: 'Space', name: 'Live Stage', gains: [2, 2, 1, 1, 2, 3, 3, 2, 2, 1], preamp: -3, reverb: 30, side: 1.35 },
  { id: 'hall', tab: 'Space', name: 'Concert Hall', gains: [2, 2, 1, 0, -1, 0, 1, 2, 2, 1], reverb: 55 },
  { id: 'cathedral', tab: 'Space', name: 'Cathedral', gains: [1, 1, 0, 0, -1, 0, 1, 1, 0, -1], reverb: 85 },
  { id: 'stadium', tab: 'Space', name: 'Stadium', gains: [2, 2, 1, 0, -2, -1, 1, 2, 1, 0], preamp: -3, reverb: 45, echo: 22, bass: 35 },
  { id: 'canyon', tab: 'Space', name: 'Canyon', gains: [0, 0, 0, 0, 0, 1, 2, 2, 1, 0], preamp: -2, reverb: 25, echo: 55 },
  { id: 'club', tab: 'Space', name: 'Empty Club', gains: [4, 3, 2, 0, -3, -4, -4, -5, -6, -8], preamp: -2, reverb: 60, bass: 70 },
  { id: 'nextdoor', tab: 'Space', name: 'Next Room', gains: [4, 3, 2, -2, -8, -12, -12, -12, -12, -12], preamp: -2, reverb: 25, bass: 60 },
  { id: 'car', tab: 'Space', name: 'Car Subwoofer', gains: [4, 2, 1, 1, 0, -1, -1, 0, 1, 0], bass: 90, phantom: 0.4, side: 0.8, reverb: 6, preamp: -3, tip: 'A boot full of subwoofer' },
  { id: 'cinema', tab: 'Space', name: 'Cinema', gains: [3, 2, 0, 0, 0, 1, 2, 2, 2, 1], bass: 60, side: 1.5, reverb: 18, squash: 0.3, preamp: -2 },
  { id: 'frontrow', tab: 'Space', name: 'Front Row', gains: [3, 2, 1, 0, 1, 2, 3, 3, 2, 1], bass: 50, reverb: 20, side: 1.2, squash: 0.2, preamp: -2 },
  { id: 'hyper', tab: 'Space', name: 'Hyperspace', gains: [2, 1, 0, 0, 0, 1, 2, 3, 3, 3], bass: 30, spin: true, spinRate: 0.9, echo: 30, reverb: 25, preamp: -2, tip: 'A fast spin trailing echoes. Use headphones' },
  { id: 'festival', tab: 'Space', name: 'Festival', gains: [3, 2, 0, -1, -2, 0, 2, 3, 2, 1], bass: 75, reverb: 38, echo: 12, side: 1.4, preamp: -3 },
  // FX
  { id: 'inst', tab: 'FX', name: 'Instrumental', gains: [1, 1, 0, 0, 0, 0, 0, 0, 1, 1], vocalCut: true, tip: 'Removes the lead vocal and keeps the bass and drums' },
  { id: 'karaoke', tab: 'FX', name: 'Karaoke', gains: [2, 2, 1, 0, 0, 0, 0, 0, 1, 1], vocalCut: true, reverb: 12, tip: 'Instrumental with a little room reverb to sing over' },
  { id: 'leadvox', tab: 'FX', name: 'Lead Vocal', gains: [-12, -10, -6, -1, 3, 5, 5, 2, -3, -8], preamp: -2, side: 0, tip: 'Pushes the centred voice forward and the band back' },
  { id: 'ghost', tab: 'FX', name: 'Ghost', gains: [0, 0, 0, 0, 0, 1, 2, 3, 3, 2], vocalCut: true, reverb: 75, speed: 0.9, tip: 'The singer vanishes into a slow, echoing room' },
  { id: 'haunted', tab: 'FX', name: 'Haunted', gains: [4, 3, 2, 0, -1, -2, -3, -5, -7, -9], preamp: -2, speed: 0.75, reverb: 70, echo: 30 },
  { id: 'dub', tab: 'FX', name: 'Dub Echo', gains: [3, 2, 1, 0, -1, 0, 0, 1, 1, 0], preamp: -2, reverb: 15, echo: 60, bass: 55 },
  { id: 'quake', tab: 'FX', name: 'Earthquake', gains: [8, 5, 2, 0, 0, 0, 0, 0, 0, 0], preamp: -3, drive: 0.2, bass: 100 },
  { id: 'blown', tab: 'FX', name: 'Blown Speaker', gains: [4, 3, 2, 2, 0, 0, -1, -2, -4, -6], preamp: -3, drive: 1, bass: 60 },
  { id: 'radio', tab: 'FX', name: 'Old Radio', gains: [-12, -12, -8, -2, 3, 6, 5, -2, -10, -12], side: 0, drive: 0.25, crackle: 0.25 },
  { id: 'gramo', tab: 'FX', name: 'Gramophone', gains: [-12, -10, -4, 2, 5, 6, 2, -4, -10, -12], side: 0, drive: 0.15, crackle: 0.9 },
  { id: 'phone', tab: 'FX', name: 'Telephone', gains: [-12, -12, -12, -6, 2, 6, 6, -2, -12, -12], side: 0 },
  { id: 'mega', tab: 'FX', name: 'Megaphone', gains: [-12, -12, -10, -4, 4, 8, 8, 2, -8, -12], preamp: -3, side: 0, drive: 0.8 },
  { id: 'walkie', tab: 'FX', name: 'Walkie-Talkie', gains: [-12, -12, -12, -8, 0, 8, 9, 0, -12, -12], preamp: -3, side: 0, drive: 0.5, crackle: 0.5 },
  { id: 'walkman', tab: 'FX', name: 'Old Walkman', gains: [-6, -2, 2, 3, 2, 1, 0, -3, -8, -12], wobble: 1, drive: 0.2, crackle: 0.15, side: 0.6 },
  { id: 'tin', tab: 'FX', name: 'Tin Can', gains: [-12, -12, -10, -6, 0, 6, 10, 6, -4, -10], preamp: -4, reverb: 10 },
  { id: 'trunk', tab: 'FX', name: 'Trunk Rattle', gains: [5, 3, 2, 2, 0, -2, -3, -3, -4, -6], bass: 100, drive: 0.4, phantom: 0.6, preamp: -4, tip: 'Bass so heavy the car is falling apart' },
  { id: 'bassonly', tab: 'FX', name: 'Just The Bass', gains: [6, 6, 4, -4, -12, -12, -12, -12, -12, -12], bass: 80, tip: 'Only the low end, to hear what the bass is doing' },
  { id: 'nobass', tab: 'FX', name: 'No Bass', gains: [-12, -12, -9, -3, 0, 0, 0, 0, 0, 0] },
  { id: 'demon', tab: 'FX', name: 'Demon', gains: [4, 3, 2, 0, 0, 0, -1, -2, -3, -4], bass: 40, speed: 0.6, drive: 0.35, reverb: 40 },
  { id: 'choir', tab: 'FX', name: 'Helium Choir', gains: [0, 0, 0, 0, 0, 1, 2, 2, 2, 2], speed: 1.5, reverb: 60, side: 1.4 },
  { id: 'drunk', tab: 'FX', name: 'Tipsy', gains: [2, 2, 1, 0, 0, 0, -1, -2, -2, -3], bass: 25, wobble: 1, speed: 0.93, reverb: 30, side: 1.5 },
  { id: 'station', tab: 'FX', name: 'Space Station', gains: [-6, -4, -2, 0, 1, 3, 4, 3, 1, 0], echo: 45, reverb: 50, side: 1.6, preamp: -2 },
];
const TABS = ['Tone', 'Genre', 'Mood', 'Space', 'FX', 'Saved'];

const ext = typeof chrome !== 'undefined' && chrome.storage;
const store = {
  get: async (keys) => (ext ? chrome.storage.local.get(keys) : {}),
  set: (obj) => ext && chrome.storage.local.set(obj),
};

const $ = (s) => document.querySelector(s);
let state = { ...DEFAULTS, gains: [...FLAT] };
let userPresets = [];
let tab = 'Tone';
let liveGains = null; // what smart mode is doing right now
const bandInputs = [];
const bandOutputs = [];

const fmtDb = (v) => (v > 0 ? '+' : '') + Number(v).toFixed(v % 1 ? 1 : 0);
const allPresets = () => [...PRESETS, ...userPresets];
const half = (v) => Math.round(v * 2) / 2;
const viewGains = () => (state.smart && liveGains ? liveGains : state.gains);

// A full copy of a place setting with anything missing filled in.
function freshPlace(p) {
  const d = DEFAULTS.place;
  const src = p || {};
  return { ...d, ...src, r: d.r.map((v, i) => (Array.isArray(src.r) && Number.isFinite(src.r[i]) ? src.r[i] : v)), rm: d.rm.map((v, i) => (Array.isArray(src.rm) ? !!src.rm[i] : v)) };
}

function save() {
  store.set({ state });
}

function usePreset(p) {
  const { id, tab: _tab, name, user, tip, ...sound } = p;
  // where the sound is placed is your choice, not the preset's, so it carries over
  const place = freshPlace(state.place);
  const keep = !!state.spinKeep; // 8D switched on with its button rides along with any preset
  if (sound.spin) place.on = false;
  state = { ...DEFAULTS, ...sound, gains: [...p.gains], place, enabled: state.enabled, preset: id };
  state.spinKeep = false;
  if (keep && !place.on) {
    state.spin = true;
    state.spinKeep = true;
  }
  liveGains = null;
  save();
  render();
}

function renderPresets() {
  const nav = $('#tabs');
  nav.textContent = '';
  for (const t of TABS) {
    const b = document.createElement('button');
    b.textContent = t;
    b.className = t === tab ? 'active' : '';
    b.addEventListener('click', () => { tab = t; renderPresets(); });
    nav.append(b);
  }

  const box = $('#presets');
  box.textContent = '';
  const list = allPresets().filter((p) => p.tab === tab);
  if (!list.length) {
    const hint = document.createElement('div');
    hint.className = 'empty';
    hint.textContent = 'Nothing saved yet. Shape a sound, name it below and press Save.';
    box.append(hint);
  }
  for (const p of list) {
    const b = document.createElement('button');
    b.className = 'chip' + (state.preset === p.id ? ' active' : '');
    b.textContent = p.name;
    b.title = p.tip || p.name;
    b.addEventListener('click', () => usePreset(p));
    if (p.user) {
      const x = document.createElement('span');
      x.className = 'del';
      x.textContent = '×';
      x.title = 'Delete this preset';
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        userPresets = userPresets.filter((u) => u.id !== p.id);
        store.set({ userPresets });
        renderPresets();
      });
      b.append(x);
    }
    box.append(b);
  }
  cuePresets();
}

// Shows the "More" tab while there are presets below the visible rows.
function cuePresets() {
  const box = $('#presets');
  const below = box.scrollHeight - box.clientHeight - box.scrollTop > 6;
  box.classList.toggle('cut', below);
  $('#more').hidden = !below;
}

function renderBands() {
  viewGains().forEach((g, i) => {
    const v = half(g);
    if (Number(bandInputs[i].value) !== v) bandInputs[i].value = v;
    const label = fmtDb(v);
    if (bandOutputs[i].textContent !== label) {
      bandOutputs[i].textContent = label;
      bandOutputs[i].classList.toggle('set', v !== 0);
    }
  });
}

function render() {
  document.body.classList.toggle('off', !state.enabled);
  $('#power').setAttribute('aria-pressed', String(state.enabled));
  renderBands();
  $('#preamp').value = state.preamp;
  $('#preampOut').textContent = fmtDb(state.preamp) + ' dB';
  $('#bass').value = state.bass;
  $('#bassOut').textContent = state.bass + '%';
  $('#reverb').value = state.reverb;
  $('#reverbOut').textContent = state.reverb + '%';
  $('#speed').value = state.speed;
  $('#speedOut').textContent = Number(state.speed).toFixed(2) + '×';
  $('#spin').setAttribute('aria-pressed', String(state.spin));
  renderPresets();
  renderPlace();
}

function tweak(change) {
  if (state.smart) { // touching a control takes over from smart mode where it stands
    state.gains = viewGains().map(half);
    state.smart = false;
  }
  change();
  state.preset = 'custom';
  save();
  render();
}

function buildBands() {
  LABELS.forEach((label, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'band';
    const out = document.createElement('output');
    const input = document.createElement('input');
    input.type = 'range';
    input.min = -12;
    input.max = 12;
    input.step = 0.5;
    input.setAttribute('aria-label', label + ' Hz');
    input.addEventListener('input', () => {
      const v = Number(input.value);
      tweak(() => { state.gains[i] = v; });
    });
    input.addEventListener('dblclick', () => tweak(() => { state.gains[i] = 0; }));
    const small = document.createElement('small');
    small.textContent = label;
    wrap.append(out, input, small);
    $('#bands').append(wrap);
    bandInputs.push(input);
    bandOutputs.push(out);
  });
}

function wire() {
  $('#power').addEventListener('click', () => { state.enabled = !state.enabled; save(); render(); });
  $('#preamp').addEventListener('input', (e) => tweak(() => { state.preamp = Number(e.target.value); }));
  $('#bass').addEventListener('input', (e) => tweak(() => { state.bass = Number(e.target.value); }));
  $('#reverb').addEventListener('input', (e) => tweak(() => { state.reverb = Number(e.target.value); }));
  $('#speed').addEventListener('input', (e) => tweak(() => { state.speed = Number(e.target.value); }));
  // 8D sits on top of whatever is selected, so the preset stays selected.
  $('#spin').addEventListener('click', () => {
    state.spin = !state.spin;
    state.spinKeep = state.spin;
    if (state.spin) state.place.on = false; // spinning and a fixed position cannot both apply
    save();
    render();
  });
  $('#reset').addEventListener('click', () => {
    tab = 'Tone';
    state.place = freshPlace();
    state.spinKeep = false;
    usePreset(PRESETS.find((p) => p.id === 'flat'));
  });

  const saveIt = () => {
    const name = $('#saveName').value.trim();
    if (!name) { $('#saveName').focus(); return; }
    const { enabled, preset, ...sound } = state;
    const p = { ...sound, gains: [...state.gains], id: 'user-' + Date.now(), tab: 'Saved', name, user: true };
    userPresets.push(p);
    store.set({ userPresets });
    $('#saveName').value = '';
    state.preset = p.id;
    tab = 'Saved';
    save();
    render();
  };
  $('#presets').addEventListener('scroll', cuePresets);
  $('#more').addEventListener('click', () => { $('#presets').scrollBy(0, 102); });
  $('#reloadTab').addEventListener('click', () => {
    if (ext && tabId !== null) { link = 'wait'; chrome.tabs.reload(tabId); }
  });
  $('#saveBtn').addEventListener('click', saveIt);
  $('#saveName').addEventListener('keydown', (e) => { if (e.key === 'Enter') saveIt(); });
}

// ---------- 360 positioning ----------
const DIRS = ['Front', 'Front right', 'Right', 'Back right', 'Back', 'Back left', 'Left', 'Front left'];
const dirName = (deg) => DIRS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
// Room layout: the five parts the mix is split into, in engine order.
const ROOM_PARTS = ['voice', 'bass', 'left', 'right', 'highs'];
const ROOM_TIPS = [
  'The centre of the mix: lead voice and solo instruments',
  'Everything below 200 Hz: bass and kick drum',
  'What sits on the left of the mix',
  'What sits on the right of the mix',
  'The top end: cymbals, hi-hats and air',
];
const MODE_HINT = {
  mix: () => 'Everything comes from ' + dirName(state.place.a).toLowerCase() + '.',
  lr: () => 'A is the left channel, B the right. Tap a name to mute it.',
  ms: () => 'A is the centre (the voice), B the rest. Tap a name to mute it.',
  room: () => 'Drag each part to its spot. Tap a name to mute it.',
};
let placeOpen = false;
let dragging = null;
let placeTimer = null;

// The dots on the pad for the current mode. Each has a letter, a name, and
// ways to read and write its angle and mute switch in state.place.
function sources() {
  const p = state.place;
  if (p.mode === 'room') {
    return ROOM_PARTS.map((name, i) => ({
      key: 'abcde'[i], name, tip: ROOM_TIPS[i],
      get: () => p.r[i], set: (v) => { p.r[i] = v; },
      muted: () => !!p.rm[i], toggle: () => { p.rm[i] = !p.rm[i]; },
    }));
  }
  const two = p.mode !== 'mix';
  return (two ? ['a', 'b'] : ['a']).map((key) => {
    const flag = key === 'a' ? 'muteA' : 'muteB';
    return {
      key, name: null, tip: 'Silence source ' + key.toUpperCase(),
      get: () => p[key], set: (v) => { p[key] = v; },
      muted: () => two && !!p[flag], toggle: () => { p[flag] = !p[flag]; },
    };
  });
}

function savePlaceSoon() {
  if (placeTimer) return;
  placeTimer = setTimeout(() => { placeTimer = null; save(); }, 40);
}

function renderPlace() {
  const p = state.place;
  const list = sources();
  $('#place').hidden = !placeOpen;
  for (const id of ['#tabs', '.presets-wrap', '#bands']) $(id).hidden = placeOpen;
  cuePresets();
  $('#placeBtn').setAttribute('aria-pressed', String(p.on));
  $('#placeOn').setAttribute('aria-pressed', String(p.on));
  $('#pad').classList.toggle('idle', !p.on);
  for (const b of document.querySelectorAll('#placeMode button')) b.classList.toggle('active', b.dataset.mode === p.mode);

  const mutes = document.querySelectorAll('#placeMutes button');
  document.querySelectorAll('#pad .dot').forEach((dot, i) => {
    const s = list[i];
    dot.hidden = !s;
    mutes[i].hidden = !s;
    if (!s) return;
    const r = (s.get() * Math.PI) / 180;
    dot.style.left = 50 + 41 * Math.sin(r) + '%';
    dot.style.top = 50 - 41 * Math.cos(r) + '%';
    dot.title = (s.name ? s.name[0].toUpperCase() + s.name.slice(1) + ': ' : '') + dirName(s.get()).toLowerCase();
    dot.classList.toggle('muted', s.muted());
    mutes[i].title = s.tip;
    mutes[i].setAttribute('aria-pressed', String(s.muted()));
    const label = s.name || (s.muted() ? 'muted' : dirName(s.get()).toLowerCase());
    mutes[i].textContent = s.key.toUpperCase() + ' ' + label;
  });
  $('#placeMutes').hidden = list.length < 2 || !p.on;
  $('#placeHint').textContent = p.on ? MODE_HINT[p.mode]() : 'Drag a dot to choose where the sound comes from.';
}

function wirePlace() {
  const pad = $('#pad');
  const angleAt = (e) => {
    const r = pad.getBoundingClientRect();
    const deg = (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI;
    return (Math.round(deg / 5) * 5 + 360) % 360;
  };
  const move = (e) => {
    const s = sources().find((x) => x.key === dragging);
    if (!s) return;
    s.set(angleAt(e));
    state.place.on = true;
    state.spin = false;
    state.spinKeep = false;
    renderPlace();
    $('#spin').setAttribute('aria-pressed', 'false');
    savePlaceSoon();
  };
  pad.addEventListener('pointerdown', (e) => {
    const dot = e.target.closest('.dot');
    if (dot) dragging = dot.dataset.key;
    else { // grab whichever dot is nearest to where the pad was pressed
      const at = angleAt(e);
      const gap = (s) => Math.abs(((s.get() - at + 540) % 360) - 180);
      dragging = sources().reduce((best, s) => (gap(s) < gap(best) ? s : best)).key;
    }
    pad.setPointerCapture(e.pointerId);
    move(e);
  });
  pad.addEventListener('pointermove', (e) => { if (dragging) move(e); });
  for (const type of ['pointerup', 'pointercancel']) pad.addEventListener(type, () => { dragging = null; save(); });

  $('#placeBtn').addEventListener('click', () => { placeOpen = !placeOpen; renderPlace(); });
  $('#placeBack').addEventListener('click', () => { placeOpen = false; renderPlace(); });
  $('#placeOn').addEventListener('click', () => {
    state.place.on = !state.place.on;
    if (state.place.on) { state.spin = false; state.spinKeep = false; }
    save();
    render();
  });
  document.querySelectorAll('#placeMutes button').forEach((b, i) => {
    b.addEventListener('click', () => {
      const s = sources()[i];
      if (!s) return;
      s.toggle();
      save();
      render();
    });
  });
  for (const b of document.querySelectorAll('#placeMode button')) {
    b.addEventListener('click', () => {
      state.place.mode = b.dataset.mode;
      state.place.on = true;
      state.spin = false;
      state.spinKeep = false;
      save();
      render();
    });
  }
}

// ---------- spectrum ----------
const BARS = 48;
let target = new Array(BARS).fill(0);
const shown = new Array(BARS).fill(0);
let lastData = -1e9;

// link: 'wait' (connecting), 'other' (a page extensions cannot run on, such
// as a settings page), 'stale' (a tab that was open before the extension
// loaded, so it has no engine), 'ok' (connected).
let link = 'wait';
let lockedAt = -1e9; // last time the page reported sound it cannot process
let tabId = null;

async function connectViz() {
  if (!ext) return;
  try {
    const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!active || !/^https?:\/\//.test(active.url || '')) {
      link = 'other';
      return;
    }
    tabId = active.id;
    const port = chrome.tabs.connect(tabId, { name: 'viz' });
    port.onMessage.addListener((m) => {
      link = 'ok';
      if (m.hooked) { target = m.bins; lastData = performance.now(); }
      if (m.locked) lockedAt = performance.now();
      if (m.gains) liveGains = m.gains;
    });
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError;
      link = active.status === 'complete' ? 'stale' : 'wait';
      setTimeout(connectViz, 1000);
    });
  } catch (e) {
    link = 'other';
  }
}

function showStatus(live) {
  let text = '';
  if (link === 'other') text = 'Vibe EQ can\'t run on this page';
  else if (link === 'stale') text = 'This tab was open before Vibe EQ loaded.';
  else if (link === 'wait') text = 'Connecting…';
  else if (!state.enabled) text = 'Equalizer is off';
  else if (!live && performance.now() - lockedAt < 600) text = 'This player keeps its sound locked';
  else if (!live) text = 'Play something, or click the page once';
  const el = $('#statusText');
  if (el.textContent !== text) el.textContent = text;
  $('#reloadTab').hidden = link !== 'stale';
  $('#status').classList.toggle('live', live && state.enabled);
}

function draw(now) {
  const cv = $('#viz');
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);

  let live = now - lastData < 600;
  if (!ext) { // plain-page preview: fake some motion
    live = true;
    link = 'ok';
    target = target.map((_, i) => 110 + 90 * Math.sin(now / 300 + i * 0.45) * Math.cos(now / 700 + i * 0.2));
    if (state.smart) liveGains = FLAT.map((_, i) => 4 * Math.sin(now / 900 + i * 0.7));
  }
  showStatus(live);
  if (state.smart) renderBands(); // the faders follow smart mode

  const bw = w / BARS;
  g.fillStyle = state.enabled ? 'rgba(235, 233, 228, 0.2)' : 'rgba(235, 233, 228, 0.08)';
  for (let i = 0; i < BARS; i++) {
    const t = live ? target[i] : 0;
    shown[i] += (t - shown[i]) * (t > shown[i] ? 0.5 : 0.15);
    const bh = Math.max(1, (shown[i] / 255) * (h - 6));
    g.fillRect(Math.round(i * bw) + 1, h - bh, Math.max(1, Math.floor(bw) - 2), bh);
  }

  // EQ curve through the ten band gains
  const gains = viewGains();
  const pts = gains.map((gain, i) => [
    (i + 0.5) * (w / gains.length),
    h / 2 - (gain / 12) * (h / 2 - 6),
  ]);
  g.beginPath();
  g.moveTo(0, pts[0][1]);
  g.lineTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    g.bezierCurveTo(mx, pts[i][1], mx, pts[i + 1][1], pts[i + 1][0], pts[i + 1][1]);
  }
  g.lineTo(w, pts[pts.length - 1][1]);
  g.strokeStyle = state.enabled ? '#ff5a1f' : '#55534f';
  g.lineWidth = 1.5;
  g.stroke();

  requestAnimationFrame(draw);
}

(async () => {
  buildBands();
  wire();
  wirePlace();
  const saved = await store.get(['state', 'userPresets']);
  state = { ...DEFAULTS, ...saved.state };
  state.place = freshPlace(state.place);
  state.gains = [...state.gains];
  state.place = { ...DEFAULTS.place, ...state.place };
  userPresets = (saved.userPresets || []).map((p) => ({ ...p, tab: 'Saved', name: p.name.replace(/^⭐ /, '') }));
  const current = allPresets().find((p) => p.id === state.preset);
  if (current) tab = current.tab;
  render();
  connectViz();
  requestAnimationFrame(draw);
})();
