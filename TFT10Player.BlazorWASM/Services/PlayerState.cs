namespace TFT10Player.BlazorWASM.Services;

// Mirrors Player.getState() in wwwroot/js/audio/player.js
public enum PlayerMode
{
    Random = 0,
    Manual = 1
}
public sealed record RandomOptions(int MinTracksMinutes, int MaxTracksMinutes, int MinPeriodMinutes, int MaxPeriodMinutes);
/// <param name="Slots">What the random mode plays: drums, main, secondary. An empty slot is null.</param>
public sealed record PlayerState(PlayerMode Mode, bool Started, TrackPeriod Period, double Duration, TrackId[] Tracks, TrackId?[] Slots, bool Intro, RandomOptions RandomOptions);
