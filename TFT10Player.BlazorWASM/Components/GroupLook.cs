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

    // These champions have such looks only in TFT, so there is one art, and the champion is not in its center
    private static readonly Dictionary<string, int> TftOnly = new()
    {
        ["bard"] = 58,
        ["jhin"] = 47,
        ["lulu"] = 62,
        ["illaoi"] = 43
    };

    // NoOrigin is not a trait and has no champions, so it has the key art of TFT with Pengu
    private const string NoOriginArt = "assets/art/NoOrigin.jpg";

    public static IEnumerable<string> AllArts => TrackId.All.SelectMany(ArtsOf).Distinct();

    /// <summary>The art for a column, with the champion in the focus.</summary>
    public static string ArtOf(TrackId track)
    {
        return Champions.TryGetValue(track, out string? champion) ? $"assets/art/{champion}.{(TftOnly.ContainsKey(champion) ? "png" : "jpg")}" : NoOriginArt;
    }
    /// <summary>The art for the whole screen, often with the rest of the band. Null when it is the same.</summary>
    public static string? WideArtOf(TrackId track)
    {
        return Champions.TryGetValue(track, out string? champion) && TftOnly.ContainsKey(champion) is false ? $"assets/art/{champion}-wide.jpg" : null;
    }
    /// <summary>What a narrow column shows of the art: from 0 (its left side) to 100 (its right side).</summary>
    public static int FocusOf(TrackId track)
    {
        return Champions.TryGetValue(track, out string? champion) ? TftOnly.GetValueOrDefault(champion, 50) : 81;
    }
    public static IEnumerable<string> ArtsOf(TrackId track)
    {
        return new[] { ArtOf(track), WideArtOf(track) }.OfType<string>();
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
}
