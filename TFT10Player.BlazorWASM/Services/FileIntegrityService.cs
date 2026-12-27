using Microsoft.JSInterop;

namespace TFT10Player.BlazorWASM.Services;

/// <summary>What the file was when it was saved.</summary>
public sealed record SavedFile(string Hash, long Size);

/// <summary>See wwwroot/js/file-integrity.js</summary>
public sealed class FileIntegrityService(IJSRuntime thisJSRuntime) : IAsyncDisposable
{
    private IJSObjectReference? module;

    /// <summary>Hashes by the path on the server. Null without the network.</summary>
    public async ValueTask<Dictionary<string, string>?> LoadExpectedAsync()
    {
        return await (await GetModuleAsync()).InvokeAsync<Dictionary<string, string>?>("loadExpected");
    }
    /// <summary>By the local name of the file.</summary>
    public async ValueTask<Dictionary<string, SavedFile>> LoadSavedAsync()
    {
        return await (await GetModuleAsync()).InvokeAsync<Dictionary<string, SavedFile>>("loadSaved");
    }
    public async ValueTask SaveSavedAsync(Dictionary<string, SavedFile> saved)
    {
        await (await GetModuleAsync()).InvokeVoidAsync("saveSaved", saved);
    }
    public async ValueTask<string> HashAsync(byte[] data)
    {
        return await (await GetModuleAsync()).InvokeAsync<string>("hash", data);
    }
    public async ValueTask<string> HashFileAsync(string file_name)
    {
        return await (await GetModuleAsync()).InvokeAsync<string>("hashFile", file_name);
    }

    private async ValueTask<IJSObjectReference> GetModuleAsync()
    {
        return module ??= await thisJSRuntime.InvokeAsync<IJSObjectReference>("import", "./js/file-integrity.js");
    }
    public async ValueTask DisposeAsync()
    {
        if(module is not null)
        {
            await module.DisposeAsync();
        }
    }
}
