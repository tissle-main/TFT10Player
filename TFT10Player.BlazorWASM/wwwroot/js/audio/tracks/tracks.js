import { TrackFile } from "./track-file.js";
import { TrackPeriod } from "./track-period.js";
import { TrackGroup } from "./track-group.js";
import { TrackType } from "./track-type.js";
import { FadeSampleReader } from "../sample-readers/fade-sample-reader.js";
import { SmoothEndSampleReader } from "../sample-readers/smooth-end-sample-reader.js";
import { OpusFile } from "../opus-file.js";
import { OpusState } from "../opus-decoders.js";
import { SampleReader } from "../sample-readers/sample-reader.js";

/**
 * Tracks manager
 * WebWorker + OPFS compatible
 */
export class Tracks
{

    static lateLoopStartSeconds = (240 / 90) * 58;
    static noOriginStartSeconds = (240 / 140) * 33;
    static earlyLoopStartSeconds = (240 / 140) * 112;

    /** @type {TrackFile[]} */
    static all = [];

    /** @type {FadeSampleReader} */
    static endTrack = null;

    /** @type {FadeSampleReader} */
    static startTrack = null;

    static startTrackFile = null;
    static endTrackFile = null;

    /* ========= Private Helpers ========= */

    /**
     * @returns {Promise<TrackFile[]>}
     */
    static async create(open) {
        const files = [
                "Early_Country_Drums.opus",
                "Early_Country_Main.opus",
                "Early_Disco_Drums.opus",
                "Early_Disco_Main.opus",
                "Early_EDM_Drums.opus",
                "Early_EDM_Main.opus",
                "Early_EightBit_Drums.opus",
                "Early_EightBit_Main.opus",
                "Early_Emo_Drums.opus",
                "Early_Emo_Main.opus",
                "Early_Heartsteel_Drums.opus",
                "Early_Heartsteel_Main.opus",
                "Early_Heartsteel_Secondary.opus",
                "Early_Hyperpop_Main.opus",
                "Early_ILLBeats_Drums.opus",
                "Early_Jazz_Main.opus",
                "Early_KDA_Drums.opus",
                "Early_KDA_Main.opus",
                "Early_KDA_Secondary.opus",
                "Early_Maestro_Main.opus",
                "Early_MixMaster_Drums.opus",
                "Early_NoOrigin_Main.opus",
                "Early_Pentakill_Drums.opus",
                "Early_Pentakill_Main.opus",
                "Early_Pentakill_Secondary.opus",
                "Early_Punk_Drums.opus",
                "Early_Punk_Main.opus",
                "Early_TrueDamage_Drums.opus",
                "Early_TrueDamage_Main.opus",
                "Early_TrueDamage_Secondary.opus",
                "Late_Country_Drums.opus",
                "Late_Country_Main.opus",
                "Late_Disco_Drums.opus",
                "Late_Disco_Main.opus",
                "Late_EDM_Drums.opus",
                "Late_EDM_Main.opus",
                "Late_EightBit_Drums.opus",
                "Late_EightBit_Main.opus",
                "Late_Emo_Drums.opus",
                "Late_Emo_Main.opus",
                "Late_Heartsteel_Drums.opus",
                "Late_Heartsteel_Main.opus",
                "Late_Heartsteel_Secondary.opus",
                "Late_Hyperpop_Main.opus",
                "Late_ILLBeats_Drums.opus",
                "Late_Jazz_Main.opus",
                "Late_KDA_Drums.opus",
                "Late_KDA_Main.opus",
                "Late_KDA_Secondary.opus",
                "Late_Maestro_Main.opus",
                "Late_MixMaster_Drums.opus",
                "Late_NoOrigin_Main.opus",
                "Late_Pentakill_Drums.opus",
                "Late_Pentakill_Main.opus",
                "Late_Pentakill_Secondary.opus",
                "Late_Punk_Drums.opus",
                "Late_Punk_Main.opus",
                "Late_TrueDamage_Drums.opus",
                "Late_TrueDamage_Main.opus",
                "Late_TrueDamage_Secondary.opus"
            ];
        const tracks = [];

        for (const fileName of files) {
            const [periodStr, groupStr, typeStr] = fileName.replace(/\.[^/.]+$/, "").split("_");

            const period = TrackPeriod[periodStr];
            const group = TrackGroup[groupStr];
            const type = TrackType[typeStr];

            const sampleLoopStart = Tracks.loopStart(period);
            const fadeDuration = SampleReader.secondsToFrames(1.0);

            const trackFile = TrackFile.create(await open(fileName), sampleLoopStart, fadeDuration);
            trackFile.trackPeriod = period;
            trackFile.trackGroup = group;
            trackFile.trackType = type;

            tracks.push(trackFile);
        }

        return tracks;
    }

    /* ========= Public ========= */

    /**
     * @param {TrackPeriod} period
     * @param {TrackGroup} group
     * @param {TrackType} type
     * @returns {TrackFile}
     */
    static findTrack(period, group, type) {
        return Tracks.all.find(
            track =>
                track.trackPeriod === period &&
                track.trackGroup === group &&
                track.trackType === type
        );
    }

    /**
     * Length of the loop, in samples
     * @param {TrackPeriod} period
     */
    static loopStart(period) {
        return SampleReader.secondsToSamples(
            period === TrackPeriod.Early ? Tracks.earlyLoopStartSeconds : Tracks.lateLoopStartSeconds
        );
    }

    /** Where the intro expects the first track, in samples */
    static get introHandoff() {
        return SampleReader.secondsToSamples(Tracks.noOriginStartSeconds);
    }

    /**
     * @param {(filename: string) => Promise<{ createReader(): SampleReader }>} open
     */
    static async init(open = OpusFile.open) {
        await OpusState.init();

        // load main tracks
        Tracks.all = await Tracks.create(open);

        // load end track
        Tracks.endTrackFile = (await open("End.opus")).createReader();
        Tracks.endTrack = new FadeSampleReader(
            new SmoothEndSampleReader(Tracks.endTrackFile),
            SampleReader.secondsToFrames(1.0)
        );

        // load start track
        Tracks.startTrackFile = (await open("Start.opus")).createReader();
        Tracks.startTrack = new FadeSampleReader(
            new SmoothEndSampleReader(Tracks.startTrackFile),
            SampleReader.secondsToFrames(1.0)
        );
    }
}