using Microsoft.JSInterop;

namespace TFT10Player.BlazorWASM.Services;

/// <summary>The music of the loading screen. It also plays on the main page while the player is silent.</summary>
public sealed class BackgroundMusicService(IJSRuntime thisJSRuntime) : IAsyncDisposable
{
    private IJSObjectReference? module;

    /// <summary>Fades the music in or out. Can be called again with the same value.</summary>
    public async ValueTask SetPlayingAsync(bool playing)
    {
        IJSObjectReference music = await GetModuleAsync();
        await music.InvokeVoidAsync("setPlaying", playing);
    }
    /// <param name="volume">0..1</param>
    public async ValueTask SetVolumeAsync(double volume)
    {
        IJSObjectReference music = await GetModuleAsync();
        await music.InvokeVoidAsync("setVolume", volume);
    }

    private async ValueTask<IJSObjectReference> GetModuleAsync()
    {
        return module ??= await thisJSRuntime.InvokeAsync<IJSObjectReference>("import", "./js/background-music.js");
    }
    public async ValueTask DisposeAsync()
    {
        if(module is not null)
        {
            await module.DisposeAsync();
        }
    }
}
