// FadeSampleReader.js
import { SampleReader } from "./sample-reader.js";

export const FadeState = Object.freeze({
    None: 0,
    FadingIn: 1,
    FadingOut: 2
});

export class FadeSampleReader extends SampleReader {

    /* ========= Static ========= */

    /**
     * Equal power: when one track replaces another, together they are as loud as each of them alone
     * @param {number} x from 0 to 1
     */
    static fade(x) {
        return Math.sin(x * Math.PI / 2);
    }

    /* ========= Instance ========= */

    /**
     * @param {SampleReader} reader
     * @param {number} fadeDuration  // in frames
     * @param {boolean} silence
     */
    constructor(reader, fadeDuration, silence = true) {
        super();
        this.reader = reader;
        this.fadeDuration = fadeDuration;
        this.fadingState = FadeState.None;
        this.fadePosition = 0;

        if (silence === false) {
            this.fullVolume();
        } else {
            this.silence();
        }
    }

    silence() {
        this.fadePosition = 0;
        this.fadingState = FadeState.None;
    }

    fullVolume() {
        this.fadePosition = this.fadeDuration;
        this.fadingState = FadeState.None;
    }

    /** Keeps the current level @param {number} frames */
    setDuration(frames) {
        this.fadePosition = Math.round(this.fadePosition / this.fadeDuration * frames);
        this.fadeDuration = frames;
    }

    // By default both fades continue from the current level, so interrupting one does not click
    fadeIn(position = this.fadePosition) {
        this.fadePosition = position;
        this.fadingState = FadeState.FadingIn;
    }

    fadeOut(position = this.fadePosition) {
        this.fadePosition = position;
        this.fadingState = FadeState.FadingOut;
    }

    /* ========= Base ========= */

    get count() {
        return this.reader.count;
    }

    get position() {
        return this.reader.position;
    }

    set position(value) {
        this.reader.position = value;
    }

    /**
     * @param {Float32Array} buffer (stereo: L/R)
     */
    read(buffer) {

        this.reader.read(buffer);

        const len = buffer.length;
        const duration = this.fadeDuration;

        let pos = this.fadePosition;
        let state = this.fadingState;

        // iterate stereo pairs
        for (let i = 0; i < len; i += 2) {
            const factor = FadeSampleReader.fade(pos / duration);

            buffer[i] *= factor;
            buffer[i + 1] *= factor;

            switch (state) {
                case FadeState.FadingIn:
                    if (pos >= duration) {
                        state = FadeState.None;
                    } else {
                        pos++;
                    }
                    break;

                case FadeState.FadingOut:
                    if (pos <= 0) {
                        state = FadeState.None;
                    } else {
                        pos--;
                    }
                    break;
            }
        }

        this.fadePosition = pos;
        this.fadingState = state;
    }
}
