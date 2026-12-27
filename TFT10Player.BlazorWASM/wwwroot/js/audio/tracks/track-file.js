import { FadeSampleReader } from "../sample-readers/fade-sample-reader.js";
import { LoopFileSampleReader } from "../sample-readers/loop-file-sample-reader.js";

/**
 * TrackFile
 * WebWorker + OPFS compatible
 */
export class TrackFile {

    /**
     * @param {LoopFileSampleReader} loopReader
     * @param {FadeSampleReader} reader
     */
    constructor(loopReader, reader) {
        this.loopReader = loopReader;
        this.reader = reader;

        /** @type {number} */
        this.trackType = 0;

        /** @type {number} */
        this.trackGroup = 0;

        /** @type {number} */
        this.trackPeriod = 0;
    }

    /* ========= Factory ========= */

    /**
     * @param {string} filePath
     * @param {number} sampleLoopStart
     * @param {number} fadeDuration // in frames
     */
    static async open(filePath, sampleLoopStart, fadeDuration) {
        const loopReader = await LoopFileSampleReader.open(
            filePath,
            sampleLoopStart
        );

        const reader = new FadeSampleReader(
            loopReader,
            fadeDuration
        );

        return new TrackFile(loopReader, reader);
    }

    /* ========= IDisposable ========= */

    dispose() {
        this.loopReader.dispose();
    }
}
