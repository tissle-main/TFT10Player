// Downloads the Set 10 trait icons, tier backgrounds and champion arts from CommunityDragon, and the art of NoOrigin from the League of Legends Wiki, into the player.
// Run once from any folder: dotnet run scripts/DownloadAssets.cs
#:property PublishAot=false
using System.Runtime.CompilerServices;

const string iconSource = "https://raw.communitydragon.org/14.1/game/assets/ux/traiticons/trait_icon_10_{0}.tft_set10.png";
const string tierSource = "https://raw.communitydragon.org/14.1/plugins/rcp-fe-lol-tft/global/default/{0}.png";
const string artSource = "https://raw.communitydragon.org/14.1/game/assets/ux/tft/championsplashes/tft10_{0}_mobile.tft_set10.png";
const string noOriginArt = "https://wiki.leagueoflegends.com/en-us/images/Teamfight_Tactics_RiseofTheElements_Promo_01.jpg";
string target = Path.Combine(ScriptFolder(), "..", "TFT10Player.BlazorWASM", "wwwroot", "assets");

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

// See GroupLook.cs
string[] champions =
[
    "ahri", "akali", "kaisa", "karthus", "olaf", "mordekaiser", "ezreal", "sett", "kayn", "ekko", "yasuo", "senna",
    "vex", "amumu", "lux", "zed", "jinx", "vi", "nami", "blitzcrank", "samira", "thresh", "riven", "caitlyn",
    "bard", "jhin", "lulu", "illaoi", "sona"
];

using HttpClient http = new();
http.DefaultRequestHeaders.UserAgent.ParseAdd("TFT10Player/1.0 (+https://github.com/tissle-main/TFT10Player)");
await DownloadAsync(icons, iconSource, Path.Combine(target, "icons"));
await DownloadAsync(tiers, tierSource, Path.Combine(target, "icons", "tiers"));
await DownloadAsync(champions.ToDictionary(name => name), artSource, Path.Combine(target, "art"));
await File.WriteAllBytesAsync(Path.Combine(target, "art", "NoOrigin.jpg"), await http.GetByteArrayAsync(noOriginArt));
Console.WriteLine("NoOrigin.jpg");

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
