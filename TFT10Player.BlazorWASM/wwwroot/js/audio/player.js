import { SampleReader } from "./sample-readers/sample-reader.js";
import { EventSampleReader } from "./sample-readers/event-sample-reader.js";
import { Mixer } from "./mixer.js";
import { PlayerMode } from "./player-mode.js";
import { pickRandomMix, toMix, tracksOf } from "./random-mix.js";
import { TrackGroup } from "./tracks/track-group.js";
import { TrackPeriod } from "./tracks/track-period.js";
import { TrackType } from "./tracks/track-type.js";
import { Tracks } from "./tracks/tracks.js";

const introMix = { drums: null, main: { group: TrackGroup.NoOrigin, type: TrackType.Main }, secondary: null };
const emptyMix = { drums: null, main: null, secondary: null };

/**
 * Decides what the mixer plays.
 * Random: timers change tracks and period. Manual: only the user does.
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
        this.mix = emptyMix; // what the random mode shows, see random-mix.js

        /** @type {((state: object) => void) | null} */
        this.onStateChanged = null;
        this.mixer.onChanged = () => this._notify();
        this.mixer.onIntroHandoff = () => this._onIntroHandoff();
    }

    /* ========= Commands ========= */

    /** Random: play from the beginning, with the intro. Manual: restart the selected tracks. */
    start()
    {
        const tracks = [...this.mixer.tracks.values()];
        const random = this.mode === PlayerMode.Random;
        this._stopTimers();
        this.mixer.restart(random);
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
        this.mixer.setTracks(tracks);
        this.started = true;
        this._notify();
    }

    clearTracks()
    {
        this._toManual();
        this.mixer.setTracks([]);
        this._notify();
    }

    /** Play another random mix now. In the manual mode it is a starting point for the user's own mix. */
    changeTracks()
    {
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
        if (this.mixer.isBeforeHandoff && this.mode === PlayerMode.Random)
        {
            this._setMix(introMix); // the intro is cut, so its first track comes now
        }
        const { targetPeriod } = this.mixer;
        this.mixer.setPeriod(targetPeriod === TrackPeriod.Early ? TrackPeriod.Late : TrackPeriod.Early);
        if (this.mode === PlayerMode.Random && this.started)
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
            intro: this.mixer.transition?.intro ?? this.mixer.intro !== null,
            randomOptions: this.randomOptions
        };
    }

    _setMix(mix, keepIntro = false)
    {
        this.mix = mix;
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
        this.tracksTimer = this._addTimer(minTracksMinutes, maxTracksMinutes, () =>
        {
            this._setMix(pickRandomMix());
            this._startTracksTimer();
            this._notify();
        });
    }

    _startPeriodTimer()
    {
        const { minPeriodMinutes, maxPeriodMinutes } = this.randomOptions;
        this.timeline.removeEvent(this.periodTimer);
        this.periodTimer = this._addTimer(minPeriodMinutes, maxPeriodMinutes, () => this.changePeriod());
    }

    _addTimer(min, max, action)
    {
        const minutes = min + Math.floor(Math.random() * (max - min + 1));
        return this.timeline.addEvent(SampleReader.secondsToSamples(minutes * 60), action);
    }

    /**
     * @param {Float32Array} buffer
     */
    read(buffer)
    {
        this.timeline.read(buffer);
    }
}
