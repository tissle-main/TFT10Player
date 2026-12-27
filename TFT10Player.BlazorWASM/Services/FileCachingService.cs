using System.Collections.Frozen;
using Microsoft.AspNetCore.Components.WebAssembly.Http;

namespace TFT10Player.BlazorWASM.Services;

public sealed class FileCachingService(BrowserFileSystemService FileSystem, FileIntegrityService Integrity, HttpClient HTTP, FileCachingProgressService FileCachingProgress)
{
    #region Static
    internal static readonly FrozenDictionary<string, string> Server_Local_Paths = FrozenDictionary.Create(
        new KeyValuePair<string, string>("assets/tracks/Start.opus", "Start.opus"),
        new KeyValuePair<string, string>("assets/tracks/End.opus", "End.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Country_Drums.opus", "Early_Country_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Country_Main.opus", "Early_Country_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Disco_Drums.opus", "Early_Disco_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Disco_Main.opus", "Early_Disco_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_EDM_Drums.opus", "Early_EDM_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_EDM_Main.opus", "Early_EDM_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_EightBit_Drums.opus", "Early_EightBit_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_EightBit_Main.opus", "Early_EightBit_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Emo_Drums.opus", "Early_Emo_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Emo_Main.opus", "Early_Emo_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Heartsteel_Drums.opus", "Early_Heartsteel_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Heartsteel_Main.opus", "Early_Heartsteel_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Heartsteel_Secondary.opus", "Early_Heartsteel_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Hyperpop_Main.opus", "Early_Hyperpop_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_ILLBeats_Drums.opus", "Early_ILLBeats_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Jazz_Main.opus", "Early_Jazz_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_KDA_Drums.opus", "Early_KDA_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_KDA_Main.opus", "Early_KDA_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_KDA_Secondary.opus", "Early_KDA_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Maestro_Main.opus", "Early_Maestro_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_MixMaster_Drums.opus", "Early_MixMaster_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_NoOrigin_Main.opus", "Early_NoOrigin_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Pentakill_Drums.opus", "Early_Pentakill_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Pentakill_Main.opus", "Early_Pentakill_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Pentakill_Secondary.opus", "Early_Pentakill_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Punk_Drums.opus", "Early_Punk_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_Punk_Main.opus", "Early_Punk_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_TrueDamage_Drums.opus", "Early_TrueDamage_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_TrueDamage_Main.opus", "Early_TrueDamage_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Early_TrueDamage_Secondary.opus", "Early_TrueDamage_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Country_Drums.opus", "Late_Country_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Country_Main.opus", "Late_Country_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Disco_Drums.opus", "Late_Disco_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Disco_Main.opus", "Late_Disco_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_EDM_Drums.opus", "Late_EDM_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_EDM_Main.opus", "Late_EDM_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_EightBit_Drums.opus", "Late_EightBit_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_EightBit_Main.opus", "Late_EightBit_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Emo_Drums.opus", "Late_Emo_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Emo_Main.opus", "Late_Emo_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Heartsteel_Drums.opus", "Late_Heartsteel_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Heartsteel_Main.opus", "Late_Heartsteel_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Heartsteel_Secondary.opus", "Late_Heartsteel_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Hyperpop_Main.opus", "Late_Hyperpop_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_ILLBeats_Drums.opus", "Late_ILLBeats_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Jazz_Main.opus", "Late_Jazz_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_KDA_Drums.opus", "Late_KDA_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_KDA_Main.opus", "Late_KDA_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_KDA_Secondary.opus", "Late_KDA_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Maestro_Main.opus", "Late_Maestro_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_MixMaster_Drums.opus", "Late_MixMaster_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_NoOrigin_Main.opus", "Late_NoOrigin_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Pentakill_Drums.opus", "Late_Pentakill_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Pentakill_Main.opus", "Late_Pentakill_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Pentakill_Secondary.opus", "Late_Pentakill_Secondary.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Punk_Drums.opus", "Late_Punk_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_Punk_Main.opus", "Late_Punk_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_TrueDamage_Drums.opus", "Late_TrueDamage_Drums.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_TrueDamage_Main.opus", "Late_TrueDamage_Main.opus"),
        new KeyValuePair<string, string>("assets/tracks/Late_TrueDamage_Secondary.opus", "Late_TrueDamage_Secondary.opus")
    );
    #endregion

    #region Instance
    private Dictionary<string, string>? expected;
    private Dictionary<string, SavedFile> saved = [];

    /// <summary>The files have been checked thoroughly since the page was loaded, so doing it again will not help.</summary>
    public bool IsRepaired { get; private set; }

    private async ValueTask CacheFileAsync(string server_path, string local_path, CancellationToken cancellation)
    {
        using HttpRequestMessage request = new(HttpMethod.Get, server_path);
        request.SetBrowserRequestCache(BrowserRequestCache.NoCache); // not an old version that the browser may remember
        using HttpResponseMessage response = await HTTP.SendAsync(request, cancellation);
        byte[] data = await response.EnsureSuccessStatusCode().Content.ReadAsByteArrayAsync(cancellation);
        string hash = await Integrity.HashAsync(data);
        if(expected?.GetValueOrDefault(server_path) is { } expected_hash && hash != expected_hash)
        {
            throw new InvalidDataException($"{server_path} has been downloaded with errors");
        }
        await FileSystem.CreateFileAsync(local_path, data);
        saved[local_path] = new SavedFile(hash, data.Length);
        await Integrity.SaveSavedAsync(saved);
    }
    /// <param name="thorough">Read the whole file. Otherwise its size and the hash that was saved with it are enough.</param>
    private async ValueTask<bool> IsValidAsync(string server_path, string local_path, bool thorough)
    {
        long size = await FileSystem.GetSizeAsync(local_path);
        if(size is 0)
        {
            return false;
        }
        SavedFile? record = saved.GetValueOrDefault(local_path);
        string? right_hash = expected?.GetValueOrDefault(server_path) ?? record?.Hash;
        if(right_hash is null)
        {
            return true; // no network, and the file is from the version that did not save hashes
        }
        if(record is not null && (record.Size != size || record.Hash != right_hash))
        {
            return false;
        }
        if(record is not null && thorough is false)
        {
            return true;
        }
        if(await Integrity.HashFileAsync(local_path) != right_hash)
        {
            return false;
        }
        saved[local_path] = new SavedFile(right_hash, size);
        await Integrity.SaveSavedAsync(saved);
        return true;
    }
    /// <summary>All files are here and none is cut. Does not need the network.</summary>
    public async ValueTask<bool> IsCachedAsync()
    {
        saved = await Integrity.LoadSavedAsync();
        foreach(string local_path in Server_Local_Paths.Values)
        {
            long size = await FileSystem.GetSizeAsync(local_path);
            if(size is 0 || (saved.GetValueOrDefault(local_path) is { } record && record.Size != size))
            {
                return false;
            }
        }
        return true;
    }
    /// <summary>Downloads the files that are missing, damaged or have a newer version.</summary>
    /// <param name="thorough">See <see cref="IsValidAsync"/></param>
    /// <exception cref="OperationCanceledException"/>
    public async ValueTask<bool> CacheAllAsync(bool thorough, CancellationToken cancellation)
    {
        IsRepaired |= thorough;
        FileCachingProgress.Retry = false;
        FileCachingProgress.CachedFiles = 0;
        await FileSystem.RemoveLegacyFilesAsync();
        expected = await Integrity.LoadExpectedAsync();
        saved = await Integrity.LoadSavedAsync();

        List<KeyValuePair<string, string>> failed_paths = await CacheAsync(Server_Local_Paths, thorough, cancellation);
        if(failed_paths.Count > 0)
        {
            FileCachingProgress.Retry = true;
            failed_paths = await CacheAsync(failed_paths, thorough, cancellation);
        }
        return failed_paths.Count is 0;
    }
    /// <returns>What could not be downloaded.</returns>
    private async ValueTask<List<KeyValuePair<string, string>>> CacheAsync(IEnumerable<KeyValuePair<string, string>> paths, bool thorough, CancellationToken cancellation)
    {
        List<KeyValuePair<string, string>> failed_paths = [];
        foreach(KeyValuePair<string, string> server_local_path in paths)
        {
            cancellation.ThrowIfCancellationRequested();
            try
            {
                (string server_path, string local_path) = server_local_path;
                FileCachingProgress.Server_Local_Path = server_local_path;
                FileCachingProgress.CurrentAction = FileCachingAction.Validating;
                if(await IsValidAsync(server_path, local_path, thorough) is false)
                {
                    FileCachingProgress.CurrentAction = FileCachingAction.Downloading;
                    await CacheFileAsync(server_path, local_path, cancellation);
                }
                FileCachingProgress.CachedFiles += 1;
            }
            catch(Exception exception) when(cancellation.IsCancellationRequested is false)
            {
                Console.WriteLine(exception);
                failed_paths.Add(server_local_path);
            }
        }
        return failed_paths;
    }
    #endregion
}