const bufferSeconds = 2;

// Everything buffered here delays the user's commands, so keep it short
const requestThresholdFrames = Math.floor(sampleRate * 0.15);
const requestSizeFrames = Math.floor(sampleRate * 0.1);

/** Interleaved samples */
class CircularBuffer
{
    constructor(capacity)
    {
        this.samples = new Float32Array(capacity);
        this.readIndex = 0;
        this.available = 0;
    }

    /** @param {Float32Array} samples much shorter than the buffer, see requestSizeFrames */
    push(samples)
    {
        const capacity = this.samples.length;
        const writeIndex = (this.readIndex + this.available) % capacity;
        const untilEnd = Math.min(samples.length, capacity - writeIndex);
        this.samples.set(samples.subarray(0, untilEnd), writeIndex);
        this.samples.set(samples.subarray(untilEnd), 0);
        this.available += samples.length;
    }

    /** What is missing is silence @param {Float32Array[]} channels */
    read(channels)
    {
        const frames = Math.min(channels[0].length, Math.floor(this.available / channels.length));
        for (let frame = 0; frame < frames; frame++)
        {
            for (const channel of channels)
            {
                channel[frame] = this.samples[this.readIndex];
                this.readIndex = (this.readIndex + 1) % this.samples.length;
            }
        }
        for (const channel of channels)
        {
            channel.fill(0, frames);
        }
        this.available -= frames * channels.length;
    }
}

/** Plays the samples that tft-player-worker.js sends when asked */
class TFTPlayerAudioProcessor extends AudioWorkletProcessor
{
    constructor({ processorOptions: { channelCount } })
    {
        super();
        this.channelCount = channelCount;
        this.buffer = new CircularBuffer(Math.ceil(sampleRate * bufferSeconds) * channelCount);
        this.requested = false;
        this.port.onmessage = ({ data }) =>
        {
            this.buffer.push(data.samples);
            this.requested = false;
        };
    }

    process(inputs, [channels])
    {
        this.buffer.read(channels);
        if (!this.requested && this.buffer.available < requestThresholdFrames * this.channelCount)
        {
            this.requested = true;
            this.port.postMessage({ type: "request", frames: requestSizeFrames });
        }
        return true; // keep the processor alive
    }
}

registerProcessor("tft-player-audio-processor", TFTPlayerAudioProcessor);
