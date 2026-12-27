namespace TFT10Player.BlazorWASM.Components;

public enum GroupTier
{
    None,
    Bronze,
    Silver,
    Gold,
    Prismatic
}
public static class GroupTiers
{
    /// <summary>
    /// The tier is the share of selected tracks, so that every group can become prismatic.
    /// Three tracks: bronze, gold, prismatic. Two: silver, prismatic. One: prismatic.
    /// </summary>
    public static GroupTier Of(int selected, int total)
    {
        return (selected * 2).CompareTo(total) switch
        {
            _ when selected is 0 => GroupTier.None,
            _ when selected == total => GroupTier.Prismatic,
            < 0 => GroupTier.Bronze,
            0 => GroupTier.Silver,
            > 0 => GroupTier.Gold
        };
    }
}
