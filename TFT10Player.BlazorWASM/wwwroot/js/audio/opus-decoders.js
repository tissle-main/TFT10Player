import { OpusDecoder } from "../lib/opus-decoder.js";

export const PacketFrames = 960; // 20 ms, the default of libopus

let decoder = null;

/**
 * Synchronous Opus decoding. All decoders live in one WebAssembly instance,
 * because every instance takes 28 MB and a mix can need dozens of them.
 */
export class OpusState
{
    /** Has to be awaited once before the first decoder is created */
    static async init()
    {
        decoder ??= new OpusDecoder({ channels: 2 });
        await decoder.ready;
    }

    constructor()
    {
        const { wasm } = decoder._common;
        const mapping = decoder._common.allocateTypedArray(2, Uint8Array, false);
        mapping.buf.set([0, 1]);
        this.pointer = wasm.opus_frame_decoder_create(48000, 2, 1, 1, mapping.ptr, 0, 0);
        this.mapping = mapping.ptr;
    }

    /**
     * @param {Uint8Array} packet
     * @param {Float32Array} output interleaved stereo
     * @returns {number} decoded frames, negative on error
     */
    decode(packet, output)
    {
        const { _input: input, _output: planar } = decoder;
        input.buf.set(packet);
        const frames = decoder._common.wasm.opus_frame_decode_float_deinterleaved(this.pointer, input.ptr, packet.length, planar.ptr);
        for (let i = 0; i < frames; i++)
        {
            output[2 * i] = planar.buf[i];
            output[2 * i + 1] = planar.buf[frames + i];
        }
        return frames;
    }

    dispose()
    {
        const { wasm } = decoder._common;
        wasm.opus_frame_decoder_destroy(this.pointer);
        wasm.free(this.pointer);
        wasm.free(this.mapping);
    }
}
