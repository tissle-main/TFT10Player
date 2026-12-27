# REQUIREMENTS
1. Installed VS2026, C#, .NET 10, Web Development with ASP.NET Core, Node.js Development
2. Installed Node.js

# RUN
1. Run TFT10Player.TrackConverter project. Wait until it finishes
2. Once: `dotnet run scripts/DownloadIcons.cs` to get the group icons
3. Run TFT10Player.BlazorWASM project. Enjoy

# DEVELOPMENT
1. Installed TailwindCSS VS2022 extension
2. Tests of the audio core: `node --test tests/*.test.js` (Node.js 22+)

# ARCHITECTURE
- `wwwroot/js/audio/mixer.js` plays the set of tracks it is told to and keeps the clock
- `wwwroot/js/audio/player.js` decides what to play: random and manual modes
- `wwwroot/js/tft-player-worker.js` runs the player, `wwwroot/js/main.js` connects it to Blazor (`TFTPlayerInteropService`)
