namespace TFT10Player.BlazorWASM.Services;

// Mirrors Player.getState() in wwwroot/js/audio/player.js
public enum PlayerMode
{
    Random = 0,
    Manual = 1
}
public sealed record RandomOptions(int MinTracksMinutes, int MaxTracksMinutes, int MinPeriodMinutes, int MaxPeriodMinutes);
public sealed record PlayerState(PlayerMode Mode, bool Started, TrackPeriod Period, double Duration, TrackId[] Tracks, bool Intro, RandomOptions RandomOptions);
