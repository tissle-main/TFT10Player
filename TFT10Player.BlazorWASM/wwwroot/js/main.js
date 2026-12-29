// Bridge between Blazor (TFTPlayerInteropService) and the audio worker

const headroom = 0.7; // stems are summed as is and go above 1.0

let current = null;
let closing = Promise.resolve();

/**
 * @param dotnet DotNetObjectReference with OnState, OnPosition and OnError
 * @param {number} volume 0..1
 * @param {object | null} choice what the user chose the last time, see Player.restore
 */
export async function open(dotnet, volume, choice)
{
    await close();

    const context = new AudioContext({ sampleRate: 48000 }); // tracks are 48 kHz and are not resampled
    const worker = new Worker(new URL("./tft-player-worker.js", import.meta.url), { type: "module" });
    const player = current = { context, worker, volume, gain: null };
    worker.postMessage({ type: "open", choice });

    const ready = new Promise((resolve, reject) =>
    {
        worker.onmessage = ({ data }) =>
        {
            if (current !== player)
            {
                reject(new Error("Closed"));
                return;
            }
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

    try
    {
        await context.audioWorklet.addModule(new URL("./tft-player-audio-processor.js", import.meta.url));
        if (current !== player)
        {
            return;
        }
        connect(player);
        await ready;
    }
    catch (error)
    {
        if (current === player) // otherwise it was closed before it was ready
        {
            throw error;
        }
    }
}

function connect(player)
{
    const { context, worker } = player;
    const node = new AudioWorkletNode(context, "tft-player-audio-processor", {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: { channelCount: 2 }
    });
    player.gain = new GainNode(context, { gain: player.volume * headroom });
    const limiter = new DynamicsCompressorNode(context, { threshold: -2, knee: 0, ratio: 20, attack: 0.001, release: 0.1 });
    node.connect(player.gain).connect(limiter).connect(context.destination);

    // From now on the worker and the processor talk directly
    worker.postMessage({ type: "processor-port", port: node.port }, [node.port]);
}

/** When it is done, the files are not locked anymore */
export function close()
{
    if (current !== null)
    {
        const { context, worker } = current;
        current = null;
        closing = closing.then(() => Promise.all([context.close(), closeWorker(worker)]));
    }
    return closing;
}

/** terminate() alone releases the files at some later moment, so the worker closes them itself before */
async function closeWorker(worker)
{
    worker.onerror = null;
    await new Promise(resolve =>
    {
        worker.addEventListener("message", ({ data }) => data.type === "closed" && resolve());
        setTimeout(resolve, 2000); // the worker has failed and does not answer
        worker.postMessage({ type: "close" });
    });
    worker.terminate();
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
    if (current !== null)
    {
        current.volume = volume;
        current.gain?.gain.setTargetAtTime(volume * headroom, current.context.currentTime, 0.02);
    }
}

/** Commands are the methods of Player listed in tft-player-worker.js */
export function send(name, ...args)
{
    current?.worker.postMessage({ type: "command", name, args });
}
