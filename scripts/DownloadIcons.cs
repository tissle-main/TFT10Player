// Downloads the Set 10 trait icons from CommunityDragon into the player.
// Run once from any folder: dotnet run scripts/DownloadIcons.cs
#:property PublishAot=false
using System.Runtime.CompilerServices;

const string source = "https://raw.communitydragon.org/14.1/game/assets/ux/traiticons/trait_icon_10_{0}.tft_set10.png";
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

using HttpClient http = new();
Directory.CreateDirectory(target);
foreach((string group, string name) in icons)
{
    byte[] icon = await http.GetByteArrayAsync(string.Format(source, name));
    await File.WriteAllBytesAsync(Path.Combine(target, $"{group}.png"), icon);
    Console.WriteLine($"{group}.png");
}

static string ScriptFolder([CallerFilePath] string path = "") => Path.GetDirectoryName(path)!;
