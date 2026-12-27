// Bridge between Blazor (TFTPlayerInteropService) and the audio worker

const headroom = 0.7; // stems are summed as is and go above 1.0

let current = null;

/** @param dotnet DotNetObjectReference with OnState, OnPosition and OnError */
export async function open(dotnet)
{
    await close();

    const context = new AudioContext({ sampleRate: 48000 }); // tracks are 48 kHz and are not resampled
    const worker = new Worker(new URL("./tft-player-worker.js", import.meta.url), { type: "module" });
    const player = current = { context, worker, gain: null };

    const ready = new Promise((resolve, reject) =>
    {
        worker.onmessage = ({ data }) =>
        {
            if (data.type === "error")
            {
                reject(new Error(data.message));
                return;
            }
            if (data.type === "position")
            {
                dotnet.invokeMethodAsync("OnPosition", data.position);
                return;
            }
            dotnet.invokeMethodAsync("OnState", data.state);
            if (data.type === "ready")
            {
                resolve();
            }
        };
        worker.onerror = event =>
        {
            reject(new Error(event.message));
            dotnet.invokeMethodAsync("OnError", event.message ?? "Worker failed");
        };
    });
    ready.catch(() => { }); // awaited below, after the worklet is loaded

    await context.audioWorklet.addModule(new URL("./tft-player-audio-processor.js", import.meta.url));
    if (current !== player)
    {
        return; // closed meanwhile
    }

    const node = new AudioWorkletNode(context, "tft-player-audio-processor", {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: { channelCount: 2 }
    });
    player.gain = new GainNode(context, { gain: headroom });
    const limiter = new DynamicsCompressorNode(context, { threshold: -2, knee: 0, ratio: 20, attack: 0.001, release: 0.1 });
    node.connect(player.gain).connect(limiter).connect(context.destination);

    // From now on the worker and the processor talk directly
    worker.postMessage({ type: "processor-port", port: node.port }, [node.port]);
    await ready;
}

export async function close()
{
    if (current === null)
    {
        return;
    }
    const { context, worker } = current;
    current = null;
    worker.terminate();
    await context.close();
}

export async function resume()
{
    await current?.context.resume();
}

export async function pause()
{
    await current?.context.suspend();
}

/** @param {number} volume 0..1 */
export function setVolume(volume)
{
    current?.gain?.gain.setTargetAtTime(volume * headroom, current.context.currentTime, 0.02);
}

/** Commands are the methods of Player listed in tft-player-worker.js */
export function send(name, ...args)
{
    current?.worker.postMessage({ type: "command", name, args });
}
