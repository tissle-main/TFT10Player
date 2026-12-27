namespace TFT10Player.BlazorWASM.Services;

// Values must match wwwroot/js/audio/tracks/track-group.js, track-type.js and track-period.js
public enum TrackGroup
{
    None = 0,
    NoOrigin = 1,
    Jazz = 2,
    Maestro = 3,
    Hyperpop = 4,
    ILLBeats = 5,
    MixMaster = 6,
    Emo = 7,
    EDM = 8,
    Punk = 9,
    Disco = 10,
    Country = 11,
    EightBit = 12,
    KDA = 13,
    Pentakill = 14,
    Heartsteel = 15,
    TrueDamage = 16
}
public enum TrackType
{
    Main = 0,
    Drums = 1,
    Secondary = 2
}
public enum TrackPeriod
{
    Early = 0,
    Late = 1
}
public readonly record struct TrackId(TrackGroup Group, TrackType Type)
{
    /// <summary>All tracks. Every one of them exists in both periods.</summary>
    public static readonly TrackId[] All =
    [
        .. from name in FileCachingService.Server_Local_Paths.Values
           where name.StartsWith("Early_")
           let parts = Path.GetFileNameWithoutExtension(name).Split('_')
           let track = new TrackId(Enum.Parse<TrackGroup>(parts[1]), Enum.Parse<TrackType>(parts[2]))
           orderby track.Group, track.Type
           select track
    ];
}
