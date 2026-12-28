# REQUIREMENTS
1. Installed VS2026, C#, .NET 10, Web Development with ASP.NET Core, Node.js Development
2. Installed Node.js

# RUN
1. Once: `dotnet run scripts/DownloadAssets.cs` to get the group icons and the champion arts
2. Run TFT10Player.BlazorWASM project. Enjoy

# DEVELOPMENT
1. Installed TailwindCSS VS2022 extension
2. Tests of the audio core: `node --test tests/*.test.js` (Node.js 22+)
3. Tests of the published site: `node tests/smoke.mjs <wwwroot> /TFT10Player/` in Chromium, `node tests/browsers.mjs <wwwroot> /TFT10Player/ <firefox or webkit> [old]` in the others (`old` is Safari before 26) (need `npm install --no-save playwright`)

# DEPLOYMENT
`.github/workflows/ci-cd.yml` tests and builds every push, and publishes `master` to GitHub Pages.
Once: Settings > Pages > Build and deployment > Source: GitHub Actions.

# TRACKS
`wwwroot/assets/tracks` holds Opus, 192 kbit/s, made with `ffmpeg -i track.wav -c:a libopus -b:a 192k track.opus`.
The original 16-bit WAV files are in the git history, in `TFT10Player.TrackConverter/Wav` of commit `e847f79`.

A file is saved only if its SHA-256 is the one in `service-worker-assets.js`, which the build creates. On the start `FileCachingService` compares
the saved hashes and sizes, and downloads what is missing, cut or has a new version. If the player cannot open the files, all of them are read and checked.

# ARCHITECTURE
- `wwwroot/js/audio/mixer.js` plays the set of tracks it is told to and keeps the clock
- `wwwroot/js/audio/opus-file.js` and `sample-readers/opus-sample-reader.js` decode the tracks piece by piece
- `wwwroot/js/audio/player.js` decides what to play: random and manual modes
- `wwwroot/js/audio/tracks/patterns.js` knows the tempo and where the patterns begin, the random mode changes tracks there
- `wwwroot/js/tft-player-worker.js` runs the player, `wwwroot/js/main.js` connects it to Blazor (`TFTPlayerInteropService`)

# LEGAL
TFT10Player was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
