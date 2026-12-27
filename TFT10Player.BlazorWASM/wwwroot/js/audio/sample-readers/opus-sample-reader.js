import { SampleReader } from "./sample-reader.js";
import { OpusState, PacketFrames } from "../opus-decoders.js";

const packetSamples = PacketFrames * SampleReader.ChannelCount;

// A decoder depends on the packets before, so after a jump it needs a run-up. RFC 7845 asks for at least 80 ms.
const runUpPackets = 10;

// A call to OPFS is slow whatever its size, so packets are read about 2.5 seconds at a time
const blockBytes = 64 * 1024;

export class OpusSampleReader extends SampleReader
{
    /** @param {import("../opus-file.js").OpusFile} file */
    constructor(file)
    {
        super();
        this.file = file;
        this._position = 0;
        this.state = null;
        this.packet = -1; // the one decoded into the buffer
        this.buffer = null;
        this.block = null; // bytes of the file from blockStart
        this.blockStart = -1;
    }

    get count()
    {
        return this.file.count;
    }

    get position()
    {
        return this._position;
    }

    set position(value)
    {
        // align to stereo (even samples)
        this._position = Math.max(0, Math.min(value & ~1, this.count));
    }

    /**
     * @param {Float32Array} buffer
     */
    read(buffer)
    {
        const length = Math.min(buffer.length, this.count - this._position);
        buffer.fill(0, length);
        for (let done = 0; done < length;)
        {
            const sample = this._position + this.file.preSkip * SampleReader.ChannelCount;
            const packet = Math.floor(sample / packetSamples);
            const offset = sample % packetSamples;
            this._decode(packet);
            const part = this.buffer.subarray(offset, Math.min(packetSamples, offset + length - done));
            buffer.set(part, done);
            done += part.length;
            this._position += part.length;
        }
    }

    _decode(packet)
    {
        if (packet === this.packet)
        {
            return;
        }
        let first = packet;
        if (this.state === null || packet !== this.packet + 1)
        {
            this.state?.dispose();
            this.state = new OpusState();
            this.buffer ??= new Float32Array(packetSamples);
            first = Math.max(0, packet - runUpPackets);
        }
        for (let i = first; i <= packet; i++)
        {
            if (this.state.decode(this._readPacket(i), this.buffer) !== PacketFrames)
            {
                this.buffer.fill(0);
            }
        }
        this.packet = packet;
    }

    _readPacket(index)
    {
        const offset = this.file.offsets[index];
        const length = this.file.lengths[index];
        if (this.blockStart < 0 || offset < this.blockStart || offset + length > this.blockStart + blockBytes)
        {
            this.block ??= new Uint8Array(blockBytes);
            this.blockStart = offset;
            this.file.handle.read(this.block, { at: offset });
        }
        const start = offset - this.blockStart;
        return this.block.subarray(start, start + length);
    }

    dispose()
    {
        this.state?.dispose();
        this.state = null;
        this.packet = -1;
    }
}
