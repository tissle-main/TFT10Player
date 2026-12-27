using TFT10Player.BlazorWASM.Services;

namespace TFT10Player.BlazorWASM.Components;

public enum GroupTier
{
    None,
    Bronze,
    Silver,
    Gold,
    Prismatic,
    Unique
}
public static class GroupTiers
{
    /// <summary>
    /// The highest tier of each group is the same as in the game (patch 14.1),
    /// and it is reached when all tracks of the group are selected.
    /// Jazz and Hyperpop are an exception: gold in the game, unique here, like the other groups with one track.
    /// </summary>
    public static GroupTier Of(TrackGroup group, int selected)
    {
        return selected is 0 ? GroupTier.None : Tiers(group)[selected - 1];
    }

    /// <summary>Tiers for 1, 2, ... selected tracks.</summary>
    private static GroupTier[] Tiers(TrackGroup group)
    {
        return group switch
        {
            TrackGroup.KDA or TrackGroup.Pentakill or TrackGroup.Heartsteel or TrackGroup.TrueDamage
                => [GroupTier.Bronze, GroupTier.Gold, GroupTier.Prismatic],
            TrackGroup.Emo or TrackGroup.EDM or TrackGroup.Punk or TrackGroup.Disco or TrackGroup.Country or TrackGroup.EightBit
                => [GroupTier.Bronze, GroupTier.Gold],
            TrackGroup.Maestro or TrackGroup.ILLBeats or TrackGroup.MixMaster or TrackGroup.Jazz or TrackGroup.Hyperpop
                => [GroupTier.Unique],
            TrackGroup.NoOrigin // not a trait in the game
                => [GroupTier.Bronze],
            _ => throw new ArgumentOutOfRangeException(nameof(group), group, null)
        };
    }
}
