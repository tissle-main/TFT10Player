using Microsoft.JSInterop;

namespace TFT10Player.BlazorWASM.Services;

/// <summary>
/// Sends commands to the player and receives its state. The player lives in a web worker,
/// so a command returns before it is applied: the result comes with <see cref="StateChanged"/>.
/// </summary>
public sealed class TFTPlayerInteropService(IJSRuntime thisJSRuntime) : IAsyncDisposable
{
    #region Instance
    private IJSObjectReference? module;
    private DotNetObjectReference<TFTPlayerInteropService>? self;

    /// <summary>Null until the player is ready.</summary>
    public PlayerState? State { get; private set; }
    public string? Error { get; private set; }
    public event Action? StateChanged;

    /// <summary>Seconds from the start of the loop, see <see cref="PlayerState.Duration"/>.</summary>
    public double Position { get; private set; }
    /// <summary>Separate from <see cref="StateChanged"/>, because it is raised several times a second.</summary>
    public event Action? PositionChanged;

    /// <param name="volume">0..1</param>
    /// <param name="choice">What the user chose the last time.</param>
    public async ValueTask OpenAsync(double volume, PlayerChoice? choice)
    {
        State = null;
        Error = null;
        Position = 0;
        try
        {
            module ??= await thisJSRuntime.InvokeAsync<IJSObjectReference>("import", "./js/main.js");
            self ??= DotNetObjectReference.Create(this);
            await module.InvokeVoidAsync("open", self, volume, choice);
        }
        catch(JSException exception)
        {
            OnError(exception.Message);
        }
    }
    public async ValueTask CloseAsync()
    {
        State = null;
        await InvokeAsync("close");
    }
    public ValueTask ResumeAsync()
    {
        return InvokeAsync("resume");
    }
    public ValueTask PauseAsync()
    {
        return InvokeAsync("pause");
    }
    /// <param name="volume">0..1</param>
    public ValueTask SetVolumeAsync(double volume)
    {
        return InvokeAsync("setVolume", volume);
    }

    public ValueTask StartAsync()
    {
        return SendAsync("start");
    }
    public ValueTask SetModeAsync(PlayerMode mode)
    {
        return SendAsync("setMode", mode);
    }
    /// <summary>Also switches to <see cref="PlayerMode.Manual"/>.</summary>
    public ValueTask SetTrackAsync(TrackId track, bool enabled)
    {
        return SendAsync("setTrack", track.Group, track.Type, enabled);
    }
    /// <summary>Also switches to <see cref="PlayerMode.Manual"/>.</summary>
    public ValueTask ClearTracksAsync()
    {
        return SendAsync("clearTracks");
    }
    public ValueTask ChangeTracksAsync()
    {
        return SendAsync("changeTracks");
    }
    public ValueTask ChangePeriodAsync()
    {
        return SendAsync("changePeriod");
    }
    /// <param name="seconds">From the start of the loop.</param>
    public ValueTask SeekAsync(double seconds)
    {
        Position = seconds; // the answer of the player comes a bit later, and the bar must not jump back meanwhile
        return SendAsync("seek", seconds);
    }
    public ValueTask SetRandomOptionsAsync(RandomOptions options)
    {
        return SendAsync("setRandomOptions", options);
    }

    private ValueTask SendAsync(string command, params object?[] args)
    {
        return InvokeAsync("send", [command, .. args]);
    }
    private async ValueTask InvokeAsync(string function, params object?[] args)
    {
        if(module is not null)
        {
            await module.InvokeVoidAsync(function, args);
        }
    }

    [JSInvokable]
    public void OnState(PlayerState state)
    {
        State = state;
        StateChanged?.Invoke();
    }
    [JSInvokable]
    public void OnPosition(double position)
    {
        Position = position;
        PositionChanged?.Invoke();
    }
    [JSInvokable]
    public void OnError(string message)
    {
        Error = message;
        StateChanged?.Invoke();
    }

    public async ValueTask DisposeAsync()
    {
        await CloseAsync();
        if(module is not null)
        {
            await module.DisposeAsync();
        }
        self?.Dispose();
    }
    #endregion
}
