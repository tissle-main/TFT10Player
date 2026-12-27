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
     * @param {{ createReader(): SampleReader }} file
     * @param {number} sampleLoopStart
     * @param {number} fadeDuration // in frames
     */
    static create(file, sampleLoopStart, fadeDuration) {
        const loopReader = new LoopFileSampleReader(
            file.createReader(),
            file.createReader(), // the tail of the previous loop sounds under the start of the next one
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
