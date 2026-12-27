using System.Globalization;
using Microsoft.JSInterop;

namespace TFT10Player.BlazorWASM.Services;

/// <summary>One volume for the player and the background music. The browser remembers it between visits.</summary>
public sealed class VolumeService(IJSRuntime JS, TFTPlayerInteropService TFTPlayer, BackgroundMusicService Music)
{
    private const string StorageKey = "volume";
    private bool loaded;

    /// <summary>0..1</summary>
    public double Value { get; private set; } = 1;

    /// <summary>Has to be called before the first sound. Later calls do nothing.</summary>
    public async ValueTask LoadAsync()
    {
        if(loaded)
        {
            return;
        }
        loaded = true;
        try
        {
            string? saved = await JS.InvokeAsync<string?>("localStorage.getItem", StorageKey);
            if(double.TryParse(saved, CultureInfo.InvariantCulture, out double value) && value is >= 0 and <= 1)
            {
                Value = value;
            }
        }
        catch(JSException)
        {
            // the storage is forbidden in the settings of the browser
        }
        await Music.SetVolumeAsync(Value);
    }
    public async ValueTask SetAsync(double value)
    {
        Value = value;
        await TFTPlayer.SetVolumeAsync(value);
        await Music.SetVolumeAsync(value);
        try
        {
            await JS.InvokeVoidAsync("localStorage.setItem", StorageKey, value.ToString(CultureInfo.InvariantCulture));
        }
        catch(JSException)
        {
            // see LoadAsync
        }
    }
}
