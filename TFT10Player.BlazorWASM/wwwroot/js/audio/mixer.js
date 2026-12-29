import { SampleReader } from "./sample-readers/sample-reader.js";
import { FadeState } from "./sample-readers/fade-sample-reader.js";
import { Tracks } from "./tracks/tracks.js";
import { TrackPeriod } from "./tracks/track-period.js";
import { samplesToPatternEnd } from "./tracks/patterns.js";

/** @typedef {{ group: number, type: number }} TrackId */
/** @typedef {import("./sample-readers/fade-sample-reader.js").FadeSampleReader} FadeSampleReader */

/** A jump is hidden behind a very short fade, otherwise it clicks. In samples. */
const rampSamples = SampleReader.secondsToSamples(0.01);

const keyOf = ({ group, type }) => `${group}:${type}`;

/**
 * Plays the set of tracks it is told to play and nothing else.
 *
 * - `tracks` is what should sound. It does not depend on the period.
 * - `voices` is what sounds right now, including voices that are still fading out.
 * - `position` is the clock of the mix. It does not depend on which voices exist.
 *
 * Changing the period and restarting are transitions: all voices fade out, then the
 * new state starts from its position with whatever `tracks` holds at that moment.
 */
export class Mixer extends SampleReader
{
    constructor()
    {
        super();
        this.period = TrackPeriod.Early;
        this._position = 0;
        this.looped = false;     // at least one loop has passed, so tails of the previous one are sounding
        this.running = false;    // the clock waits for the first sound
        this.placed = false;     // the user has chosen where the first sound will be

        /** @type {Map<string, TrackId>} */
        this.tracks = new Map();
        /** @type {Map<FadeSampleReader, string>} reader -> track key */
        this.voices = new Map();
        /** @type {FadeSampleReader | null} */
        this.intro = null;
        /** @type {{ period: number, intro: boolean, position: number } | null} */
        this.transition = null;
        /** Length of the fades that begin from now on, in frames */
        this.fadeFrames = SampleReader.secondsToFrames(1);
        /** @type {(() => void) | null} */
        this.patternEndCallback = null;

        /** @type {{ position: number, left: number } | null} a jump that waits for the ramp down to finish */
        this.jump = null;
        this.rampUp = 0; // samples left

        /** Called on the exact sample where the intro expects the first track */
        this.onIntroHandoff = null;
        /** Called when a transition is completed or the intro is over */
        this.onChanged = null;

        this.buffer = new Float32Array(0);
    }

    /* ========= Commands ========= */

    /**
     * @param {Iterable<TrackId>} tracks
     * @param {boolean} keepIntro let the intro play to its end under the new tracks
     */
    setTracks(tracks, keepIntro = false)
    {
        this.tracks = this._existing(tracks);
        if (this.transition !== null)
        {
            // the transition picks the new set up when it completes
            this.transition.intro &&= keepIntro;
            return;
        }
        if (!keepIntro)
        {
            this._fadeOut(this.intro);
        }
        this._syncVoices();
    }

    /**
     * Calls back once, one bar before the end of a pattern
     * @param {(() => void) | null} callback
     */
    onPatternEnd(callback)
    {
        this.patternEndCallback = callback;
    }

    /** The period that is playing or, during a transition, the one that is about to */
    get targetPeriod()
    {
        return this.transition?.period ?? this.period;
    }

    /**
     * @param {number} period
     * @param {number} position in samples, where the new period starts
     */
    setPeriod(period, position = 0)
    {
        if (period === this.targetPeriod)
        {
            return;
        }
        if (period === this.period && !this.transition.intro)
        {
            // changed back before the fade out has finished
            this.transition = null;
            this._syncVoices();
            return;
        }
        this.placed = false;
        this._beginTransition(period, false, position);
    }

    /**
     * Fade everything out and start anew, without tracks
     * @param {number} period
     * @param {boolean} intro
     * @param {number} position in samples, where the period starts
     */
    restart(period, intro, position)
    {
        this.tracks = new Map();
        this._beginTransition(period, intro, position);
    }

    /**
     * Choose what the first sound will be, without playing it
     * @param {number} period
     * @param {Iterable<TrackId>} tracks
     */
    prepare(period, tracks)
    {
        this.period = period;
        this.tracks = this._existing(tracks);
        this._position = 0;
        this.jump = null;
        this.placed = false;
    }

    /**
     * Choose where the first sound will be, also the first one instead of the intro that has not begun yet.
     * Does nothing when the music already plays or the user has chosen the place.
     * @param {number} position in samples
     */
    startFrom(position)
    {
        if (!this.transition?.intro && (this.running || this.placed))
        {
            return;
        }
        if (this.transition !== null)
        {
            this.transition.position = position;
            return;
        }
        this._position = position;
    }

    /**
     * Jump inside the loop
     * @param {number} position in samples
     */
    seek(position)
    {
        if (this.transition !== null)
        {
            return; // the position is already chosen
        }
        position = Math.max(0, Math.min(position, Tracks.loopStart(this.period) - SampleReader.ChannelCount)) & ~1;
        this.jump = { position, left: this.jump?.left ?? rampSamples };
        this.placed = !this.running;
    }

    /** Where the mix is or, right after a seek, is about to be */
    get targetPosition()
    {
        return this.jump?.position ?? this._position;
    }

    /** The intro is playing or about to, and the first track has not joined it yet */
    get isBeforeHandoff()
    {
        if (this.transition !== null)
        {
            return this.transition.intro;
        }
        return this.intro !== null
            && this.intro.fadingState !== FadeState.FadingOut
            && this._position < Tracks.introHandoff;
    }

    /** @returns {Map<string, TrackId>} */
    _existing(tracks)
    {
        return new Map([...tracks]
            .filter(({ group, type }) => Tracks.findTrack(this.period, group, type) !== undefined)
            .map(({ group, type }) => [keyOf({ group, type }), { group, type }]));
    }

    /* ========= Voices ========= */

    /** @param {FadeSampleReader | null} reader */
    _fadeOut(reader)
    {
        reader?.setDuration(this.fadeFrames);
        reader?.fadeOut();
    }

    _syncVoices()
    {
        for (const [reader, key] of this.voices)
        {
            if (!this.tracks.has(key))
            {
                this._fadeOut(reader);
            }
        }
        for (const [key, { group, type }] of this.tracks)
        {
            const { reader } = Tracks.findTrack(this.period, group, type);
            if (!this.voices.has(reader))
            {
                this._addVoice(reader, key);
                reader.silence();
            }
            reader.setDuration(this.fadeFrames);
            reader.fadeIn();
        }
    }

    _addVoice(reader, key)
    {
        this._alignVoice(reader);
        this.voices.set(reader, key);
        this.running = true;
    }

    _alignVoice(reader)
    {
        // The same moment exists twice in a file: near the start and, with the tail of the previous loop, after loopStart
        const withTail = this._position + Tracks.loopStart(this.period);
        reader.position = this.looped && withTail < reader.count ? withTail : this._position;
    }

    _removeSilentVoices()
    {
        const isSilent = reader => reader.fadePosition === 0 && reader.fadingState !== FadeState.FadingIn;
        for (const reader of this.voices.keys())
        {
            if (isSilent(reader))
            {
                this.voices.delete(reader);
            }
        }
        if (this.intro !== null && (isSilent(this.intro) || this.intro.position >= this.intro.count))
        {
            this.intro = null;
            this.onChanged?.();
        }
    }

    /* ========= Jump ========= */

    _completeJump()
    {
        const wasBeforeHandoff = this.isBeforeHandoff;
        this._position = this.jump.position;
        this.jump = null;
        this.rampUp = rampSamples;
        for (const reader of this.voices.keys())
        {
            this._alignVoice(reader);
        }
        if (this.intro === null)
        {
            return;
        }
        if (wasBeforeHandoff && this._position < this.intro.count)
        {
            this.intro.position = this._position;
        }
        else
        {
            this.intro = null; // skipped, or the first track has already joined and must not do it again
        }
        if (wasBeforeHandoff && this._position >= Tracks.introHandoff)
        {
            this.onIntroHandoff?.();
        }
        this.onChanged?.();
    }

    /** Volume around a jump, from 1 to 0 and back */
    _applyRamp(buffer)
    {
        if (this.jump === null && this.rampUp === 0)
        {
            return;
        }
        for (let i = 0; i < buffer.length; i++)
        {
            if (this.jump !== null)
            {
                buffer[i] *= this.jump.left / rampSamples;
                this.jump.left--;
            }
            else if (this.rampUp > 0)
            {
                buffer[i] *= 1 - this.rampUp / rampSamples;
                this.rampUp--;
            }
        }
    }

    /* ========= Transition ========= */

    _beginTransition(period, intro, position)
    {
        this.transition = { period, intro, position };
        this.jump = null;
        for (const reader of this.voices.keys())
        {
            this._fadeOut(reader);
        }
        this._fadeOut(this.intro);
    }

    _completeTransition()
    {
        const { period, intro, position } = this.transition;
        this.transition = null;
        this.voices.clear();
        this.period = period;
        this._position = position;
        this.rampUp = position > 0 ? rampSamples : 0;
        this.looped = false;
        this.intro = null;
        if (intro)
        {
            this.intro = Tracks.startTrack;
            this.intro.position = 0;
            this.intro.setDuration(this.fadeFrames);
            this.intro.fullVolume();
            this.running = true;
        }
        for (const [key, { group, type }] of this.tracks)
        {
            const { reader } = Tracks.findTrack(period, group, type);
            this._addVoice(reader, key);
            reader.fullVolume();
        }
        this.onChanged?.();
    }

    /* ========= SampleReader ========= */

    get count()
    {
        return Infinity;
    }

    get position()
    {
        return this._position;
    }

    /**
     * @param {Float32Array} buffer
     */
    read(buffer)
    {
        while (buffer.length > 0)
        {
            const length = Math.min(buffer.length, this._samplesToNextChange());
            this._mix(buffer.subarray(0, length));
            this._applyRamp(buffer.subarray(0, length));
            this._advance(length);
            buffer = buffer.subarray(length);
        }
    }

    /** How far the current state is valid. Splitting there keeps the changes sample accurate. */
    _samplesToNextChange()
    {
        if (this.transition !== null)
        {
            let frames = this.intro?.fadePosition ?? 0;
            for (const reader of this.voices.keys())
            {
                frames = Math.max(frames, reader.fadePosition);
            }
            if (frames > 0)
            {
                return frames * SampleReader.ChannelCount;
            }
            this._completeTransition();
        }
        if (this.jump !== null)
        {
            if (this.jump.left > 0)
            {
                return Math.min(this.jump.left, this.isBeforeHandoff ? Tracks.introHandoff - this._position : Infinity);
            }
            this._completeJump();
        }
        if (this.isBeforeHandoff)
        {
            return Tracks.introHandoff - this._position;
        }
        if (this.patternEndCallback !== null && this.running)
        {
            const left = samplesToPatternEnd(this.period, this._position);
            if (left > 0)
            {
                return left;
            }
            const callback = this.patternEndCallback;
            this.patternEndCallback = null;
            callback();
            return this._samplesToNextChange();
        }
        return Infinity;
    }

    _mix(buffer)
    {
        buffer.fill(0);
        if (this.buffer.length < buffer.length)
        {
            this.buffer = new Float32Array(buffer.length);
        }
        const span = this.buffer.subarray(0, buffer.length);
        const readers = [...this.voices.keys()];
        if (this.intro !== null)
        {
            readers.push(this.intro);
        }
        for (const reader of readers)
        {
            reader.read(span);
            SampleReader.fastAdd(buffer, span);
        }
    }

    _advance(length)
    {
        const beforeHandoff = this.transition === null && this.isBeforeHandoff;
        if (this.running)
        {
            this._position += length;
            const loopStart = Tracks.loopStart(this.period);
            if (this._position >= loopStart)
            {
                this._position -= loopStart;
                this.looped = true;
            }
        }
        this._removeSilentVoices();
        if (beforeHandoff && this._position >= Tracks.introHandoff)
        {
            this.onIntroHandoff?.();
        }
    }
}
