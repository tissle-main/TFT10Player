import { SampleReader } from "../sample-readers/sample-reader.js";
import { TrackPeriod } from "./track-period.js";

/**
 * All tracks of a period have the same tempo and the same structure. The bars where patterns begin were found
 * by comparing the neighbouring bars of all tracks. Most patterns have 8 bars, with breaks of 2 or 4 bars between some.
 * The first 4 bars are almost silent: the last pattern of the previous loop ends there.
 */
const structures = {
    [TrackPeriod.Early]: { barSeconds: 240 / 140, bars: 112, patterns: [4, 12, 20, 28, 36, 40, 48, 56, 58, 66, 74, 82, 90, 98, 100, 108] },
    [TrackPeriod.Late]: { barSeconds: 240 / 90, bars: 58, patterns: [4, 12, 20, 28, 32, 34, 42, 46, 54] }
};

/** @returns {number} in seconds */
export function barsToSeconds(period, bars)
{
    return structures[period].barSeconds * bars;
}

/** Length of the loop, in seconds */
export function loopSeconds(period)
{
    return barsToSeconds(period, structures[period].bars);
}

/** Where the first pattern begins, in samples */
export function firstPattern(period)
{
    return SampleReader.secondsToSamples(barsToSeconds(period, structures[period].patterns[0]));
}

/**
 * @param {number} period
 * @param {number} position in the loop, in samples
 * @returns {number} samples left to the beginning of the last bar of a pattern, 0 if it is now
 */
export function samplesToPatternEnd(period, position)
{
    const loop = SampleReader.secondsToSamples(loopSeconds(period));
    const distances = structures[period].patterns.map(bar =>
    {
        const moment = SampleReader.secondsToSamples(barsToSeconds(period, bar - 1));
        return (moment - position + loop) % loop;
    });
    return Math.min(...distances);
}
