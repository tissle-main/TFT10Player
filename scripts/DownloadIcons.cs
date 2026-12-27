// Downloads the Set 10 trait icons and tier backgrounds from CommunityDragon into the player.
// Run once from any folder: dotnet run scripts/DownloadIcons.cs
#:property PublishAot=false
using System.Runtime.CompilerServices;

const string iconSource = "https://raw.communitydragon.org/14.1/game/assets/ux/traiticons/trait_icon_10_{0}.tft_set10.png";
const string tierSource = "https://raw.communitydragon.org/14.1/plugins/rcp-fe-lol-tft/global/default/{0}.png";
string target = Path.Combine(ScriptFolder(), "..", "TFT10Player.BlazorWASM", "wwwroot", "assets", "icons");

// TrackGroup name -> name in the game files
Dictionary<string, string> icons = new()
{
    ["Jazz"] = "jazz",
    ["Maestro"] = "classical",
    ["Hyperpop"] = "hyperpop",
    ["ILLBeats"] = "illbeats",
    ["MixMaster"] = "dj",
    ["Emo"] = "bigsad",
    ["EDM"] = "edm",
    ["Punk"] = "punk",
    ["Disco"] = "funk",
    ["Country"] = "country",
    ["EightBit"] = "8bit",
    ["KDA"] = "kda",
    ["Pentakill"] = "pentakill",
    ["Heartsteel"] = "heartsteel",
    ["TrueDamage"] = "truedamage"
};

// GroupTier name -> name in the client files
Dictionary<string, string> tiers = new()
{
    ["Bronze"] = "bronze",
    ["Silver"] = "silver",
    ["Gold"] = "gold",
    ["Prismatic"] = "chromatic",
    ["Unique"] = "unique"
};

using HttpClient http = new();
await DownloadAsync(icons, iconSource, target);
await DownloadAsync(tiers, tierSource, Path.Combine(target, "tiers"));

async Task DownloadAsync(Dictionary<string, string> files, string source, string folder)
{
    Directory.CreateDirectory(folder);
    foreach((string name, string sourceName) in files)
    {
        byte[] image = await http.GetByteArrayAsync(string.Format(source, sourceName));
        await File.WriteAllBytesAsync(Path.Combine(folder, $"{name}.png"), image);
        Console.WriteLine($"{name}.png");
    }
}

static string ScriptFolder([CallerFilePath] string path = "") => Path.GetDirectoryName(path)!;
