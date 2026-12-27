using Microsoft.JSInterop;
using KristofferStrube.Blazor.FileSystem;
using JSFile = KristofferStrube.Blazor.FileAPI.File;

namespace TFT10Player.BlazorWASM.Services;

public sealed class BrowserFileSystemService(IStorageManagerService StorageManager, IJSRuntime JS) : IAsyncDisposable
{
    #region Static
    private const string RootFolder = "Tracks"; // opus-file.js reads from it
    private const string LegacyRootFolder = "TFT10Player";
    private const string LegacyFile = "End.opus";

    private static readonly FileSystemGetDirectoryOptions GetRootDirectoryOptions = new()
    {
        Create = true
    };
    private static readonly FileSystemRemoveOptions RemoveRootDirectioryOptions = new()
    {
        Recursive = true
    };
    #endregion

    #region Instance
    private IJSObjectReference? writer;

    private async ValueTask<FileSystemDirectoryHandle> GetRootDirectoryHandleAsync()
    {
        FileSystemDirectoryHandle root_directory_handle = await StorageManager.GetOriginPrivateDirectoryAsync();
        return await root_directory_handle.GetDirectoryHandleAsync(RootFolder, GetRootDirectoryOptions);
    }
    public async ValueTask CreateFileAsync(string file_name, byte[] data)
    {
        await GetRootDirectoryHandleAsync(); // creates the folder
        writer ??= await JS.InvokeAsync<IJSObjectReference>("import", "./js/file-writer.js");
        await writer.InvokeVoidAsync("write", RootFolder, file_name, data);
    }
    public async ValueTask RemoveFileAsync(string file_name)
    {
        FileSystemDirectoryHandle root_directory_handle = await GetRootDirectoryHandleAsync();
        await root_directory_handle.RemoveEntryAsync(file_name);
    }
    public async ValueTask<JSFile> GetFileAsync(string file_name)
    {
        FileSystemDirectoryHandle root_directory_handle = await GetRootDirectoryHandleAsync();
        FileSystemFileHandle file_handle = await root_directory_handle.GetFileHandleAsync(file_name);
        return await file_handle.GetFileAsync();
    }
    /// <summary>Zero when there is no file. An interrupted write leaves an empty one.</summary>
    public async ValueTask<long> GetSizeAsync(string file_name)
    {
        try
        {
            await using JSFile file = await GetFileAsync(file_name);
            return (long)await file.GetSizeAsync();
        }
        catch
        {
            return 0;
        }
    }
    /// <summary>Earlier versions kept 4.3 GB of raw PCM and a track that was never played.</summary>
    public async ValueTask RemoveLegacyFilesAsync()
    {
        try
        {
            FileSystemDirectoryHandle root_directory_handle = await StorageManager.GetOriginPrivateDirectoryAsync();
            await root_directory_handle.RemoveEntryAsync(LegacyRootFolder, RemoveRootDirectioryOptions);
        }
        catch
        {
            // already removed
        }
        try
        {
            await RemoveFileAsync(LegacyFile);
        }
        catch
        {
            // already removed
        }
    }
    public async ValueTask ClearAllAsync()
    {
        FileSystemDirectoryHandle root_directory_handle = await StorageManager.GetOriginPrivateDirectoryAsync();
        await root_directory_handle.GetDirectoryHandleAsync(RootFolder, GetRootDirectoryOptions); // removing what does not exist is an error
        await root_directory_handle.RemoveEntryAsync(RootFolder, RemoveRootDirectioryOptions);
    }
    public async ValueTask DisposeAsync()
    {
        if(writer is not null)
        {
            await writer.DisposeAsync();
        }
    }
    #endregion
}