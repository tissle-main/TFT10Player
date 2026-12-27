using System.Collections.Frozen;

namespace TFT10Player.BlazorWASM.Services;

public sealed class FileCachingService(BrowserFileSystemService FileSystem, HttpClient HTTP, FileCachingProgressService FileCachingProgress)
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
    private async ValueTask CacheFileAsync(KeyValuePair<string, string> server_local_path, CancellationToken cancellation)
    {
        byte[] data = await HTTP.GetByteArrayAsync(server_local_path.Key, cancellation);
        await FileSystem.CreateFileAsync(server_local_path.Value, data);
    }
    public async ValueTask<bool> IsCachedAsync()
    {
        foreach(string local_path in Server_Local_Paths.Values)
        {
            if(await FileSystem.FileHasDataAsync(local_path) is false)
            {
                return false;
            }
        }
        return true;
    }
    /// <exception cref="OperationCanceledException"/>
    public async ValueTask<bool> CacheAllAsync(CancellationToken cancellation)
    {
        FileCachingProgress.Retry = false;
        FileCachingProgress.CachedFiles = 0;
        await FileSystem.RemoveLegacyFilesAsync();
        Dictionary<string, string> failed_paths = [];
        foreach(KeyValuePair<string, string> server_local_path in Server_Local_Paths)
        {
            cancellation.ThrowIfCancellationRequested();
            try
            {
                FileCachingProgress.Server_Local_Path = server_local_path;
                FileCachingProgress.CurrentAction = FileCachingAction.Validating;
                if(await FileSystem.FileHasDataAsync(server_local_path.Value) is false)
                {
                    FileCachingProgress.CurrentAction = FileCachingAction.Downloading;
                    await CacheFileAsync(server_local_path, cancellation);
                }
                FileCachingProgress.CachedFiles += 1;
            }
            catch(Exception exception) when(cancellation.IsCancellationRequested is false)
            {
                Console.WriteLine(exception);
                failed_paths.Add(server_local_path.Key, server_local_path.Value);
            }
        }
        if(failed_paths.Count is 0)
        {
            return true;
        }
        FileCachingProgress.Retry = true;
        int twice_failed_count = 0;
        foreach(KeyValuePair<string, string> server_local_path in failed_paths)
        {
            cancellation.ThrowIfCancellationRequested();
            try
            {
                FileCachingProgress.Server_Local_Path = server_local_path;
                FileCachingProgress.CurrentAction = FileCachingAction.Validating;
                if(await FileSystem.FileHasDataAsync(server_local_path.Value) is false)
                {
                    FileCachingProgress.CurrentAction = FileCachingAction.Downloading;
                    await CacheFileAsync(server_local_path, cancellation);
                }
                FileCachingProgress.CachedFiles += 1;
            }
            catch when(cancellation.IsCancellationRequested is false)
            {
                twice_failed_count += 1;
            }
        }
        return twice_failed_count is 0;
    }
    #endregion
}