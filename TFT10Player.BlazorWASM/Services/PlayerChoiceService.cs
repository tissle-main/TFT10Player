using System.Text.Json;
using Microsoft.JSInterop;

namespace TFT10Player.BlazorWASM.Services;

/// <param name="Tracks">What the user has selected. The mix of the random mode is not kept: it makes a new one on the start.</param>
public sealed record PlayerChoice(PlayerMode Mode, TrackPeriod Period, TrackId[] Tracks, RandomOptions? RandomOptions);

/// <summary>What the user has chosen in the player. The browser remembers it between visits, like the volume in <see cref="VolumeService"/>.</summary>
public sealed class PlayerChoiceService(IJSRuntime JS)
{
    private const string StorageKey = "player";
    private string? saved;

    /// <summary>Null when nothing has been saved or it cannot be read.</summary>
    public async ValueTask<PlayerChoice?> LoadAsync()
    {
        try
        {
            saved = await JS.InvokeAsync<string?>("localStorage.getItem", StorageKey);
            return saved is null ? null : JsonSerializer.Deserialize<PlayerChoice>(saved, JsonSerializerOptions.Web);
        }
        catch(Exception exception) when(exception is JSException or JsonException)
        {
            // the storage is forbidden in the settings of the browser, or something else has written there
            return null;
        }
    }
    /// <summary>Can be called on every change of the state: writes only when the choice is different.</summary>
    public async ValueTask SaveAsync(PlayerState state)
    {
        PlayerChoice choice = new(state.Mode, state.Period, state.Mode is PlayerMode.Manual || state.Started is false ? state.Tracks : [], state.RandomOptions);
        string json = JsonSerializer.Serialize(choice, JsonSerializerOptions.Web);
        if(json == saved)
        {
            return;
        }
        saved = json;
        try
        {
            await JS.InvokeVoidAsync("localStorage.setItem", StorageKey, json);
        }
        catch(JSException)
        {
            // see LoadAsync
        }
    }
}
