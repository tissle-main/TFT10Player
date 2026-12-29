// Owns the player. Receives commands from main.js and sends samples straight to the AudioWorkletProcessor.
import { OpusFile } from "./audio/opus-file.js";
import { Player } from "./audio/player.js";
import { Tracks } from "./audio/tracks/tracks.js";

const commands = new Set([
    "start", "setMode", "setTrack", "clearTracks", "changeTracks", "changePeriod", "seek", "setRandomOptions"
]);

const player = new Player();
player.onStateChanged = state => self.postMessage({ type: "state", state });

// The first message is "open" with what the user chose the last time.
// Commands that arrive before the files are open wait here and then run in order
let open;
const ready = new Promise(resolve => open = resolve).then(async choice =>
{
    await Tracks.init();
    player.restore(choice);
});
ready.then(
    () => self.postMessage({ type: "ready", state: player.getState() }),
    error => self.postMessage({ type: "error", message: String(error) })
);

self.onmessage = async ({ data }) =>
{
    if (data.type === "open")
    {
        open(data.choice);
        return;
    }
    if (data.type === "close")
    {
        OpusFile.closeAll();
        await ready.catch(() => { }); // stops at the file that was being opened
        self.postMessage({ type: "closed" });
        return;
    }
    try
    {
        await ready;
    }
    catch
    {
        return; // already reported
    }
    if (OpusFile.closed)
    {
        return;
    }
    if (data.type === "processor-port")
    {
        connect(data.port);
    }
    else if (data.type === "command" && commands.has(data.name))
    {
        try
        {
            player[data.name](...data.args);
            sendPosition();
        }
        catch (error)
        {
            self.reportError(error); // an error in an async function does not reach worker.onerror in main.js by itself
        }
    }
};

let sentPosition = 0;

function sendPosition()
{
    sentPosition = player.position;
    self.postMessage({ type: "position", position: sentPosition });
}

function connect(port)
{
    port.onmessage = ({ data }) =>
    {
        if (data.type === "request" && !OpusFile.closed)
        {
            const samples = new Float32Array(data.frames * 2);
            player.read(samples);
            port.postMessage({ type: "push", samples }, [samples.buffer]);
            if (Math.abs(player.position - sentPosition) >= 0.25)
            {
                sendPosition();
            }
        }
    };
}
