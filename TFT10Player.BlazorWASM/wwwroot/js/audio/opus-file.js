import { SampleReader } from "./sample-readers/sample-reader.js";
import { PacketFrames } from "./opus-decoders.js";
import { OpusSampleReader } from "./sample-readers/opus-sample-reader.js";

/**
 * Ogg Opus file in OPFS. Only the index of packets is kept in memory.
 */
export class OpusFile
{
    /** Open files. They are locked until closed, so they can be neither deleted nor opened again. */
    static opened = new Set();
    static closed = false;

    /** @param {FileSystemSyncAccessHandle} handle */
    constructor(handle)
    {
        this.handle = handle;
        this._createIndex();
    }

    static async open(filename)
    {
        const root = await navigator.storage.getDirectory();
        const directory = await root.getDirectoryHandle("Tracks");
        const file = await directory.getFileHandle(filename);
        const handle = await file.createSyncAccessHandle();
        if (OpusFile.closed)
        {
            handle.close();
            throw new Error("The player is closed");
        }
        OpusFile.opened.add(handle);
        return new OpusFile(handle);
    }

    /** Closes everything for good, also the files that are being opened right now */
    static closeAll()
    {
        OpusFile.closed = true;
        for (const handle of OpusFile.opened)
        {
            handle.close();
        }
        OpusFile.opened.clear();
    }

    createReader()
    {
        return new OpusSampleReader(this);
    }

    get packetCount()
    {
        return this.lengths.length;
    }

    dispose()
    {
        this.handle.close();
    }

    /** https://datatracker.ietf.org/doc/html/rfc7845 */
    _createIndex()
    {
        const bytes = new Uint8Array(this.handle.getSize());
        this.handle.read(bytes, { at: 0 });
        const view = new DataView(bytes.buffer);
        const offsets = [];
        const lengths = [];
        let granule = 0;
        let start = -1;
        let isComplete = false;
        for (let page = 0; page < bytes.length;)
        {
            if (view.getUint32(page) !== 0x4f676753) // OggS
            {
                throw new Error("Damaged Ogg file");
            }
            isComplete = (bytes[page + 5] & 4) !== 0; // "end of stream" of the last page
            granule = Number(view.getBigInt64(page + 6, true));
            const segments = bytes[page + 26];
            let offset = page + 27 + segments;
            start = offset;
            for (let i = 0; i < segments; i++)
            {
                const length = bytes[page + 27 + i];
                offset += length;
                if (length < 255)
                {
                    offsets.push(start);
                    lengths.push(offset - start);
                    start = offset;
                }
            }
            if (start !== offset)
            {
                throw new Error("Packets that continue on the next page are not supported");
            }
            page = offset;
            if (page > bytes.length)
            {
                isComplete = false;
            }
        }
        if (!isComplete)
        {
            throw new Error("The Ogg file is cut"); // otherwise the track would become silent in the middle
        }

        // the first two packets are headers
        const [head] = offsets;
        if (view.getUint32(head) !== 0x4f707573 || bytes[head + 9] !== 2) // Opus
        {
            throw new Error("Stereo Opus is expected");
        }
        this.preSkip = view.getUint16(head + 10, true);
        this.offsets = Uint32Array.from(offsets.slice(2));
        this.lengths = Uint16Array.from(lengths.slice(2));
        /** Length of the sound, in samples */
        this.count = (granule - this.preSkip) * SampleReader.ChannelCount;
        if (Math.ceil(granule / PacketFrames) !== this.packetCount)
        {
            throw new Error("Opus packets of 20 ms are expected");
        }
    }
}
