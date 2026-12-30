# KeyFinder

An offline-first piano and key finder for rehearsal. React, TypeScript, Vite, Web Audio. All fonts, icons and analysis code are bundled. No account, remote audio API or external sample server is used by the app.

## Local use

Use Node 24 with npm. Run these in the extracted folder.

```sh
npm ci
npm test
npm run build
npm run preview
```

Open the localhost URL printed by Vite. Use npm run dev for editing (offline support is enabled in production builds only). Do not open index.html directly. A phone needs HTTPS for microphone and service workers.

## Publish separately from the portfolio

Create a new empty GitHub repository named keyfinder under Chrisvmat. For free GitHub Pages choose public if you are comfortable sharing the source. In that repository open Settings → Pages → Build and deployment → Source → GitHub Actions. In the extracted project folder, with Git installed and GitHub access enabled, run:

```sh
git init -b main
git add .
git commit -m "Build offline KeyFinder"
git remote add origin https://github.com/Chrisvmat/keyfinder.git
git push -u origin main
```

The included .github/workflows/pages.yml tests and builds on main. If Pages settings are unavailable before your first push, set the source afterwards and rerun KeyFinder Pages in Actions. The expected address is https://chrisvmat.github.io/keyfinder/ after successful deployment. Relative asset paths and service worker scope keep the app under this folder. GitHub Pages projects on the same host share origin storage. Avoid saving sensitive text.

## Android installation and acceptance checks

1. Open the deployed address in Android Chrome. Wait until the footer says Offline ready. Use Settings → Install app or Chrome's Install / Add to Home screen option. Launch the installed icon once online.
2. Select a different key and light mode. Close the app, enable airplane mode, reopen and check the theme, key, all 13 piano keys, simultaneous touches, a scale, chords and a local file. Grant microphone permission to test live recording. Re-enable the network after testing.
3. Check both orientations. Test the microphone in a quiet room and compare with the piano. Use headphones to avoid feeding playback into the mic.
4. Updates precache a versioned bundle. Use Restart to update when prompted. Clearing site data removes offline files and preferences. Reconnect to download them again.

## Features and limits

- Swipe the note strip or tap the arrows. Tap or swipe Major and Minor. The highlighted tonic and dots show the major or natural minor scale. Tap the relative key to switch. The arrows step by one semitone. In the Transpose tab enter chord symbols separated by spaces, choose the shift, then copy the result. Does not pitch-shift audio or parse lyrics.
- Play individual notes or triads. Choose a synthesized voice, toggle sustain, reverse scale direction, or loop. Scales use eighth notes and chords last two beats. The drone is a continuous tonic. Bass fretboard uses standard four-string tuning.
- Detector combines tuning-adjusted spectral peaks, pitch classes, bass evidence, stable chord changes, ending notes and major/minor profile correlation. Humming is the default. It tracks stable voice pitches using normalized autocorrelation. With fewer than three notes it reports pitches only. Instruments uses the microphone for mixed music. System audio uses the browser sharing picker where supported. Choose a playing tab and include audio. A display track is required by the picker and disabled immediately. Only audio is processed. Android Chrome users can select a local audio file instead. Rankings are heuristic. Relative keys, strong harmonics, tuning differences, noise, short melodies and key changes can mislead it. The test suite checks synthetic chords, not real-world accuracy.
- Microphone capture lasts up to 20 seconds. Local files are decoded in browser memory, then up to 60 seconds from the first two channels (with a fallback for opposing phases) are analysed. Use short clips under 32 MB, especially on phones. Browser codec support varies. No audio is saved. Theme, key, voice and last chord text persist locally.
- Tests run with Node's TypeScript support. Run npm test for scale intervals, chord quality, slash chords, silence and synthetic chord and fourth/fifth stress cases at two volume levels. The production build typechecks and generates the offline cache list.
