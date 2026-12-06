# Vibe EQ

A browser extension that reshapes the sound of anything playing in a tab: YouTube, Spotify, SoundCloud, web radio and most other sites. It has a 10-band equalizer, 102 one-tap presets, an 8D effect and 360° positioning.

It works in Brave, Chrome, Edge and other Chromium browsers.

## Install

The extension is not in a store, so it is loaded from this folder.

1. Download or clone this repository.
2. Open `brave://extensions` (or `chrome://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder.
5. Refresh any tab that was already open, then play something.

After you change or update the files, click the reload arrow on the extension's card and refresh the tab again.

## Using it

Click the Vibe EQ icon in the toolbar while a tab is playing.

- **Presets:** pick a tab (Tone, Genre, Mood, Space, FX), then tap a preset. Each tab holds more than fits: scroll, or tap **More**. Hover over a preset to see what it does.
- **Faders:** ten bands from 32 Hz to 16 kHz, each ±12 dB. Double-click a fader to set it back to 0.
- **Bass:** boosts 40 to 120 Hz, the range you feel. This is stronger than the 32 and 64 faders.
- **Preamp, Reverb, Speed:** overall level, room reverb, and playback speed (pitch follows speed).
- **8D:** the music circles your head.
- **360°:** choose where the sound comes from (see below).
- **Reset:** back to flat.
- **Save:** type a name at the bottom and press Save. Your presets appear under the Saved tab.
- **Power switch:** turns all processing off without losing your settings.

8D and 360° need headphones.

## Presets

| Tab | What is in it | Examples |
|---|---|---|
| Tone | General shaping | Smart, Bass Boost, Deep Bass, Vocal, Clarity, Podcast, Night Mode |
| Genre | Tuned for a style | Hip-Hop, Afrobeats, Amapiano, Gengetone, Drill, Rhumba, Rock, Jazz |
| Mood | Speed, tape and atmosphere | Slowed Reverb, Nightcore, Lo-Fi Tape, Vinyl, Lullaby, Gym, Sleep |
| Space | Rooms and movement | 8D, Vortex, Wide Stereo, Concert Hall, Cinema, Car Subwoofer |
| FX | Stranger effects | Instrumental, Karaoke, Old Radio, Telephone, Trunk Rattle, Demon |

Two presets work differently from the rest:

- **Smart** listens to the song and keeps adjusting the faders to balance it.
- **Phantom Bass** adds bass harmonics so small speakers, which cannot play deep bass, seem to reach lower.

## 360° positioning

The pad is a top-down view of your head. Drag a dot around the ring to place a sound.

| Mode | Dot A | Dot B |
|---|---|---|
| One source | The whole sound | Not used |
| Left · Right | The left channel | The right channel |
| Voice · Band | The centre of the mix, usually the voice | Everything around it |

With two sources, tap a name under the mode buttons ("A front", "B left") to mute that source.

### Room layout

The **Room** mode splits the mix into five parts and gives each its own dot:

| Dot | Part | What it carries |
|---|---|---|
| A | Voice | The centre of the mix between 200 Hz and 5 kHz: lead voice and solo instruments |
| B | Bass | Everything below 200 Hz: bass and kick drum |
| C | Left | What sits on the left of the mix |
| D | Right | What sits on the right of the mix |
| E | Highs | The top end: cymbals, hi-hats and air |

Drag each dot to where you want that part, and tap a name under the mode buttons to mute it.

The parts are cut by stereo position and pitch range, not by recognising instruments, so they overlap: a guitar in the centre travels with the voice, and a singer's breathy top end travels with the highs. Bass is also hard for the ear to locate, so moving dot B changes less than moving the others.

Your position stays as you switch presets. Turning on 8D switches positioning off, and the reverse. **Back** returns to the presets and faders.

## 8D with other presets

Tap **8D** in the top bar and it stays on while you switch presets, so you can spin Bass Boost, Slowed Reverb or anything else. Tap it again to stop.

## Limits

- **Two voices in the centre cannot be separated.** Most podcasts and interviews are mixed this way, so both people move, or mute, together. Separate placement only works when the recording keeps them on different stereo channels.
- **Vocal removal is approximate.** Instrumental and Karaoke cancel the centre of the mix. Songs with wide or doubled vocals leave some voice behind.
- **Some players cannot be processed.** If a site plays a file straight from another server without permission to read it, the browser gives extensions silence. Vibe EQ leaves those playing untouched and the popup says "This player keeps its sound locked".
- **Video calls are skipped** on purpose.
- **Browser pages** such as settings and the extension store do not allow extensions.
- **Laptop and phone speakers cannot play deep bass.** Use Phantom Bass there; the Bass slider is for headphones and real speakers.
- **Front and back are subtle.** Left and right are obvious on headphones; front versus back differs mainly in tone.
- **Speed presets may be reset** by players that control their own playback rate.

## Permissions

- **Read and change data on all sites:** needed to reach the audio or video element on whichever site is playing. The extension makes no network requests of its own, except a header-only check of a media file's address on the site you are already on.
- **Storage:** saves your settings and presets on your own machine.

Nothing is collected or sent anywhere.

## Files

| File | What it does |
|---|---|
| `manifest.json` | Extension settings and permissions |
| `content.js` | The audio engine: runs on each page and processes the sound |
| `hook.js` | Tells the engine about players a site creates without putting them on the page (Spotify and SoundCloud do this) |
| `popup.html`, `popup.css`, `popup.js` | The control panel and the preset list |
| `icons/` | Toolbar icons |

To add a preset, add a line to the `PRESETS` list at the top of `popup.js`. The comment above the list explains each field.

## Troubleshooting

- **No change in the sound:** refresh the tab. Tabs open before the extension was loaded or reloaded have no engine; the popup offers a **Reload tab** button when it detects this.
- **"Play something, or click the page once":** browsers only allow audio processing after you interact with the page. Click anywhere on it.
- **Volume dips on bass hits:** the heaviest bass presets are hitting the limiter. Lower Preamp a few dB.
- **Sound is silent after installing another equalizer extension:** only one extension can process a player at a time. Disable the other one and refresh.
