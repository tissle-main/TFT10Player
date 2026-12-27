using TFT10Player.BlazorWASM.Services;

namespace TFT10Player.BlazorWASM.Components;

/// <summary>Names and pictures of groups and tracks.</summary>
public static class GroupLook
{
    // The files are named after champions, see scripts/DownloadAssets.cs
    private static readonly Dictionary<TrackId, string> Champions = new()
    {
        [new(TrackGroup.KDA, TrackType.Main)] = "ahri",
        [new(TrackGroup.KDA, TrackType.Drums)] = "akali",
        [new(TrackGroup.KDA, TrackType.Secondary)] = "kaisa",
        [new(TrackGroup.Pentakill, TrackType.Main)] = "karthus",
        [new(TrackGroup.Pentakill, TrackType.Drums)] = "olaf",
        [new(TrackGroup.Pentakill, TrackType.Secondary)] = "mordekaiser",
        [new(TrackGroup.Heartsteel, TrackType.Main)] = "ezreal",
        [new(TrackGroup.Heartsteel, TrackType.Drums)] = "sett",
        [new(TrackGroup.Heartsteel, TrackType.Secondary)] = "kayn",
        [new(TrackGroup.TrueDamage, TrackType.Main)] = "ekko",
        [new(TrackGroup.TrueDamage, TrackType.Drums)] = "yasuo",
        [new(TrackGroup.TrueDamage, TrackType.Secondary)] = "senna",
        [new(TrackGroup.Emo, TrackType.Main)] = "vex",
        [new(TrackGroup.Emo, TrackType.Drums)] = "amumu",
        [new(TrackGroup.EDM, TrackType.Main)] = "lux",
        [new(TrackGroup.EDM, TrackType.Drums)] = "zed",
        [new(TrackGroup.Punk, TrackType.Main)] = "jinx",
        [new(TrackGroup.Punk, TrackType.Drums)] = "vi",
        [new(TrackGroup.Disco, TrackType.Main)] = "nami",
        [new(TrackGroup.Disco, TrackType.Drums)] = "blitzcrank",
        [new(TrackGroup.Country, TrackType.Main)] = "samira",
        [new(TrackGroup.Country, TrackType.Drums)] = "thresh",
        [new(TrackGroup.EightBit, TrackType.Main)] = "riven",
        [new(TrackGroup.EightBit, TrackType.Drums)] = "caitlyn",
        [new(TrackGroup.Jazz, TrackType.Main)] = "bard",
        [new(TrackGroup.Maestro, TrackType.Main)] = "jhin",
        [new(TrackGroup.Hyperpop, TrackType.Main)] = "lulu",
        [new(TrackGroup.ILLBeats, TrackType.Drums)] = "illaoi",
        [new(TrackGroup.MixMaster, TrackType.Drums)] = "sona"
    };

    // NoOrigin is not a trait and has no champions, so it has the key art of TFT with Pengu
    private const string NoOriginArt = "assets/art/NoOrigin.jpg";

    public static IEnumerable<string> AllArts => Champions.Values.Select(ArtPath).Append(NoOriginArt);

    public static string ArtOf(TrackId track)
    {
        return Champions.TryGetValue(track, out string? champion) ? ArtPath(champion) : NoOriginArt;
    }
    public static string IconOf(TrackGroup group)
    {
        return group is TrackGroup.NoOrigin ? "assets/icons/NoOrigin.svg" : $"assets/icons/{group}.png";
    }
    public static string NameOf(TrackGroup group)
    {
        return group switch
        {
            TrackGroup.NoOrigin => "No Origin",
            TrackGroup.ILLBeats => "ILLBEATS",
            TrackGroup.MixMaster => "Mixmaster",
            TrackGroup.EightBit => "8-bit",
            TrackGroup.KDA => "K/DA",
            TrackGroup.TrueDamage => "True Damage",
            _ => group.ToString()
        };
    }
    private static string ArtPath(string champion) => $"assets/art/{champion}.png";
}
