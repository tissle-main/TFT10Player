// Downloads the Set 10 trait icons, tier backgrounds and champion arts from CommunityDragon, and some of the arts from the League of Legends Wiki, into the player.
// Run once from any folder: dotnet run scripts/DownloadAssets.cs
#:property PublishAot=false
using System.Runtime.CompilerServices;
using System.Text.Json;

const string iconSource = "https://raw.communitydragon.org/14.1/game/assets/ux/traiticons/trait_icon_10_{0}.tft_set10.png";
const string tierSource = "https://raw.communitydragon.org/14.1/plugins/rcp-fe-lol-tft/global/default/{0}.png";
const string gameData = "https://raw.communitydragon.org/14.1/plugins/rcp-be-lol-game-data/global/default";
const string wikiSource = "https://wiki.leagueoflegends.com/en-us/images/thumb/{0}-full.png/1280px-{0}-full.png";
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

// Champion in GroupLook.cs -> skin that it wears in Remix Rumble
Dictionary<string, string> skins = new()
{
    ["ahri"] = "K/DA Ahri",
    ["akali"] = "K/DA Akali",
    ["kaisa"] = "K/DA Kai'Sa",
    ["karthus"] = "Pentakill Karthus",
    ["olaf"] = "Pentakill Olaf",
    ["mordekaiser"] = "Pentakill Mordekaiser",
    ["ezreal"] = "HEARTSTEEL Ezreal",
    ["sett"] = "HEARTSTEEL Sett",
    ["kayn"] = "HEARTSTEEL Kayn",
    ["ekko"] = "True Damage Ekko",
    ["yasuo"] = "True Damage Yasuo",
    ["senna"] = "True Damage Senna",
    ["vex"] = "Vex",
    ["amumu"] = "Emumu",
    ["lux"] = "Empyrean Lux",
    ["zed"] = "Empyrean Zed",
    ["jinx"] = "Zombie Slayer Jinx",
    ["vi"] = "Heartache Vi",
    ["nami"] = "Space Groove Nami",
    ["blitzcrank"] = "Space Groove Blitz & Crank",
    ["samira"] = "High Noon Samira",
    ["thresh"] = "High Noon Thresh",
    ["riven"] = "Arcade Riven",
    ["caitlyn"] = "Arcade Caitlyn",
    ["sona"] = "DJ Sona"
};

// Champions with looks that exist only in TFT -> their cards in Legends of Runeterra
Dictionary<string, string> cards = new()
{
    ["bard"] = "06RU001_Jazz",
    ["jhin"] = "06RU002_Maestro",
    ["lulu"] = "03IO002_Hyperpop",
    ["illaoi"] = "06BW006_ILLBEATS"
};

using HttpClient http = new();
http.DefaultRequestHeaders.UserAgent.ParseAdd("TFT10Player/1.0 (+https://github.com/tissle-main/TFT10Player)");
await DownloadAsync(icons, iconSource, Path.Combine(target, "icons"));
await DownloadAsync(tiers, tierSource, Path.Combine(target, "icons", "tiers"));
await DownloadAsync(cards, wikiSource, Path.Combine(target, "art"));
await DownloadSkinsAsync(Path.Combine(target, "art"));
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

// {champion}.jpg has the champion in the center, {champion}-wide.jpg is the whole art
async Task DownloadSkinsAsync(string folder)
{
    using JsonDocument json = JsonDocument.Parse(await http.GetByteArrayAsync($"{gameData}/v1/skins.json"));
    ILookup<string, JsonElement> by_name = json.RootElement.EnumerateObject().Select(skin => skin.Value)
        .ToLookup(skin => skin.GetProperty("name").GetString()!, StringComparer.OrdinalIgnoreCase);
    foreach((string champion, string name) in skins)
    {
        JsonElement skin = by_name[name].FirstOrDefault();
        if(skin.ValueKind is JsonValueKind.Undefined)
        {
            string similar = string.Join(", ", by_name.Select(names => names.Key).Where(other => other.Contains(name.Split(' ')[^1], StringComparison.OrdinalIgnoreCase)));
            throw new InvalidOperationException($"There is no skin \"{name}\". Similar: {similar}");
        }
        foreach((string property, string suffix) in new[] { ("splashPath", ""), ("uncenteredSplashPath", "-wide") })
        {
            string path = skin.GetProperty(property).GetString()!.Replace("/lol-game-data/assets", "").ToLowerInvariant();
            await File.WriteAllBytesAsync(Path.Combine(folder, $"{champion}{suffix}.jpg"), await http.GetByteArrayAsync(gameData + path));
        }
        Console.WriteLine($"{champion}.jpg: {name}");
    }
}

static string ScriptFolder([CallerFilePath] string path = "") => Path.GetDirectoryName(path)!;
