import { SampleReader } from "./sample-readers/sample-reader.js";
import { EventSampleReader } from "./sample-readers/event-sample-reader.js";
import { Mixer } from "./mixer.js";
import { PlayerMode } from "./player-mode.js";
import { pickRandomMix, toMix, tracksOf } from "./random-mix.js";
import { TrackGroup } from "./tracks/track-group.js";
import { TrackPeriod } from "./tracks/track-period.js";
import { TrackType } from "./tracks/track-type.js";
import { Tracks } from "./tracks/tracks.js";
import { barsToSeconds, firstPattern } from "./tracks/patterns.js";

const introMix = { drums: null, main: { group: TrackGroup.NoOrigin, type: TrackType.Main }, secondary: null };
const emptyMix = { drums: null, main: null, secondary: null };

/** @typedef {{ group: number, type: number }} TrackId */

/**
 * Decides what the mixer plays.
 * Random: timers change tracks and period, a timer that has gone off waits for the end of the pattern. Manual: only the user does.
 * Switching the mode keeps the current mix playing.
 */
export class Player
{
    constructor()
    {
        this.mode = PlayerMode.Random;
        this.started = false;
        this.randomOptions = {
            minTracksMinutes: 1,
            maxTracksMinutes: 1,
            minPeriodMinutes: 5,
            maxPeriodMinutes: 5
        };

        this.mixer = new Mixer();
        this.timeline = new EventSampleReader(this.mixer);
        this.tracksTimer = null;
        this.periodTimer = null;
        this.due = { tracks: false, period: false }; // changes that wait for the end of the pattern
        this.mix = emptyMix; // what the random mode shows, see random-mix.js

        /** @type {((state: object) => void) | null} */
        this.onStateChanged = null;
        this.mixer.onChanged = () => this._notify();
        this.mixer.onIntroHandoff = () => this._onIntroHandoff();
    }

    /**
     * Continue with what the user had chosen before. Nothing plays until a command starts it.
     * Anything can be in the storage of the browser, so what does not make sense is left out.
     * @param {{ mode?: number, period?: number, tracks?: TrackId[], randomOptions?: object } | null} choice
     */
    restore(choice)
    {
        const { mode, period, tracks, randomOptions } = choice ?? {};
        if (Object.values(PlayerMode).includes(mode))
        {
            this.mode = mode;
        }
        this.mixer.prepare(
            Object.values(TrackPeriod).includes(period) ? period : this.mixer.period,
            Array.isArray(tracks) ? tracks.filter(track => track instanceof Object) : []
        );
        const minutes = Object.entries(randomOptions ?? {}).filter(([name, value]) => name in this.randomOptions && Number.isInteger(value));
        this.setRandomOptions(Object.fromEntries(minutes));
    }

    /* ========= Commands ========= */

    /** Random: play from the beginning, with the intro. Manual: restart the selected tracks in the same period. */
    start()
    {
        const tracks = [...this.mixer.tracks.values()];
        const random = this.mode === PlayerMode.Random;
        const period = random ? TrackPeriod.Early : this.mixer.targetPeriod;
        const beginning = this.mixer.placed ? this.mixer.targetPosition : firstPattern(period);
        this._stopTimers();
        this._setFade(1);
        this.mixer.restart(period, random, random ? 0 : beginning); // the intro always plays from its own beginning
        this.mix = emptyMix;
        if (!random)
        {
            this.mixer.setTracks(tracks);
        }
        this.started = true;
        this._notify();
    }

    setMode(mode)
    {
        if (mode === this.mode)
        {
            return;
        }
        this.mode = mode;
        this._stopTimers();
        if (mode === PlayerMode.Random && this.started && !this.mixer.isBeforeHandoff)
        {
            if (this.mixer.tracks.size === 0)
            {
                this._skipSilence();
                this._setMix(pickRandomMix());
            }
            else
            {
                this.mix = toMix([...this.mixer.tracks.values()]);
            }
            this._startTimers();
        }
        this._notify();
    }

    /** Turning a track on or off by hand switches to the manual mode */
    setTrack(group, type, enabled)
    {
        this._toManual();
        const tracks = [...this.mixer.tracks.values()].filter(t => t.group !== group || t.type !== type);
        if (enabled)
        {
            tracks.push({ group, type });
        }
        this._setFade(1);
        this._skipSilence();
        this.mixer.setTracks(tracks);
        this.started = true;
        this._notify();
    }

    clearTracks()
    {
        this._toManual();
        this._setFade(1);
        this.mixer.setTracks([]);
        this._notify();
    }

    /** Play another random mix now. In the manual mode it is a starting point for the user's own mix. */
    changeTracks()
    {
        this._skipSilence();
        this._setMix(pickRandomMix());
        this.started = true;
        if (this.mode === PlayerMode.Random)
        {
            this._startTimers();
        }
        this._notify();
    }

    changePeriod()
    {
        if (!this.started)
        {
            const other = this.mixer.period === TrackPeriod.Early ? TrackPeriod.Late : TrackPeriod.Early;
            this.mixer.prepare(other, this.mixer.tracks.values()); // a transition would play the restored tracks
            this._notify();
            return;
        }
        if (this.mixer.isBeforeHandoff && this.mode === PlayerMode.Random)
        {
            this._setMix(introMix); // the intro is cut, so its first track comes now
        }
        const period = this.mixer.targetPeriod === TrackPeriod.Early ? TrackPeriod.Late : TrackPeriod.Early;
        const random = this.mode === PlayerMode.Random;
        this._setFade(random ? this._barSeconds : 1);
        this.mixer.setPeriod(period, random ? firstPattern(period) : 0); // the random mode has no pause there
        if (this.mode === PlayerMode.Random)
        {
            if (this.tracksTimer === null)
            {
                this._startTracksTimer();
            }
            this._startPeriodTimer();
        }
        this._notify();
    }

    /** @param {number} seconds from the start of the loop */
    seek(seconds)
    {
        if (Number.isFinite(seconds))
        {
            this.mixer.seek(SampleReader.secondsToSamples(seconds));
        }
    }

    /** @param {Partial<Player["randomOptions"]>} options takes effect from the next timer */
    setRandomOptions(options)
    {
        const next = { ...this.randomOptions, ...options };
        for (const name of ["Tracks", "Period"])
        {
            const min = `min${name}Minutes`;
            const max = `max${name}Minutes`;
            next[min] = Math.max(1, next[min]);
            next[max] = Math.max(1, next[max]);
            if (next[min] > next[max])
            {
                // the value that was changed wins
                if (options[min] !== undefined) next[max] = next[min];
                else next[min] = next[max];
            }
        }
        this.randomOptions = next;
        this._notify();
    }

    /* ========= State ========= */

    /** Seconds from the start of the loop */
    get position()
    {
        return this.mixer.targetPosition / SampleReader.SamplesPerSecond;
    }

    getState()
    {
        return {
            mode: this.mode,
            started: this.started,
            period: this.mixer.targetPeriod,
            duration: Tracks.loopStart(this.mixer.targetPeriod) / SampleReader.SamplesPerSecond,
            tracks: [...this.mixer.tracks.values()],
            slots: [this.mix.drums, this.mix.main, this.mix.secondary],
            fade: this.mixer.fadeFrames / SampleReader.FramesPerSecond,
            intro: this.mixer.transition?.intro ?? this.mixer.intro !== null,
            randomOptions: this.randomOptions
        };
    }

    get _barSeconds()
    {
        return barsToSeconds(this.mixer.period, 1);
    }

    /** The bars before the first pattern are almost silent. If the music is about to begin there, the user would think that nothing has happened. */
    _skipSilence()
    {
        this.mixer.startFrom(firstPattern(this.mixer.targetPeriod));
    }

    _setFade(seconds)
    {
        this.mixer.fadeFrames = SampleReader.secondsToFrames(seconds);
    }

    /** In the random mode tracks change during one bar */
    _setMix(mix, keepIntro = false)
    {
        this.mix = mix;
        this._setFade(this.mode === PlayerMode.Random && !keepIntro ? this._barSeconds : 1);
        this.mixer.setTracks(tracksOf(mix), keepIntro);
    }

    _notify()
    {
        this.onStateChanged?.(this.getState());
    }

    /* ========= Timers ========= */

    _onIntroHandoff()
    {
        if (this.mode !== PlayerMode.Random)
        {
            return;
        }
        this._setMix(introMix, true);
        this._startTimers();
        this._notify();
    }

    _toManual()
    {
        this.mode = PlayerMode.Manual;
        this._stopTimers();
    }

    _stopTimers()
    {
        this.timeline.clear();
        this.tracksTimer = null;
        this.periodTimer = null;
        this.due = { tracks: false, period: false };
        this.mixer.onPatternEnd(null);
    }

    _startTimers()
    {
        this._startTracksTimer();
        this._startPeriodTimer();
    }

    _startTracksTimer()
    {
        const { minTracksMinutes, maxTracksMinutes } = this.randomOptions;
        this.timeline.removeEvent(this.tracksTimer);
        this.due.tracks = false;
        this.tracksTimer = this._addTimer(minTracksMinutes, maxTracksMinutes, "tracks");
    }

    _startPeriodTimer()
    {
        const { minPeriodMinutes, maxPeriodMinutes } = this.randomOptions;
        this.timeline.removeEvent(this.periodTimer);
        this.due.period = false;
        this.periodTimer = this._addTimer(minPeriodMinutes, maxPeriodMinutes, "period");
    }

    /** @param {"tracks" | "period"} change */
    _addTimer(min, max, change)
    {
        const minutes = min + Math.floor(Math.random() * (max - min + 1));
        const wait = barsToSeconds(this.mixer.targetPeriod, 4); // a half of a pattern: on average the change comes on time
        return this.timeline.addEvent(SampleReader.secondsToSamples(minutes * 60 - wait), () =>
        {
            this.due[change] = true;
            this.mixer.onPatternEnd(() => this._onPatternEnd());
        });
    }

    _onPatternEnd()
    {
        const { tracks, period } = this.due;
        if (tracks)
        {
            this._setMix(pickRandomMix());
            this._startTracksTimer();
        }
        if (period)
        {
            this.changePeriod();
        }
        this._notify();
    }

    /**
     * @param {Float32Array} buffer
     */
    read(buffer)
    {
        this.timeline.read(buffer);
    }
}
