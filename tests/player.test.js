// Run from the repository root: node --test tests/*.test.js   (Node 22+)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Fake files: every track is a constant signal, the length of the tail differs from file to file
const second = 96000;
const loop = { Early: 192, Late: (240 / 90) * 58 };
async function open(name)
{
    const tail = 6 + [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 12;
    const seconds = name === "Start.opus" ? 62.5 : name === "End.opus" ? 5 : loop[name.split("_")[0]] + tail;
    const count = Math.floor(seconds * 48000) * 2;
    return {
        createReader: () => ({
            count,
            position: 0,
            read(buffer)
            {
                const length = Math.max(0, Math.min(buffer.length, count - this.position));
                buffer.fill(0.1, 0, length).fill(0, length);
                this.position += length;
            },
            dispose() { }
        })
    };
}

const js = "../TFT10Player.BlazorWASM/wwwroot/js/audio/";
const { Tracks } = await import(js + "tracks/tracks.js");
const { TrackGroup: G } = await import(js + "tracks/track-group.js");
const { TrackType: T } = await import(js + "tracks/track-type.js");
const { TrackPeriod: P } = await import(js + "tracks/track-period.js");
const { PlayerMode } = await import(js + "player-mode.js");
const { Player } = await import(js + "player.js");
const { pickRandomMix, toMix, tracksOf } = await import(js + "random-mix.js");

const reader = (period, group, type) => Tracks.findTrack(period, group, type).reader;
const buffer = new Float32Array(9600);

/** Plays and checks that all voices stay in sync with the clock. Returns the last buffer's peak. */
function play(player, seconds)
{
    for (let i = 0; i < Math.round(seconds * 10); i++)
    {
        player.read(buffer);
    }
    const { mixer } = player;
    const length = Tracks.loopStart(mixer.period);
    for (const voice of mixer.voices.keys())
    {
        assert.equal(voice.position % length, mixer.position, "voice is out of sync");
    }
    return Math.max(...buffer);
}
const voices = player => [...player.mixer.voices.keys()].map(v => Tracks.all.find(t => t.reader === v));
const names = player => player.getState().tracks.map(t => `${t.group}:${t.type}`).sort();

let player;
beforeEach(async () =>
{
    await Tracks.init(open);
    player = new Player();
});

test("period change during the intro does not lead to silence", () =>
{
    player.start();
    play(player, 10);
    player.changePeriod();
    assert.ok(play(player, 3) > 0);
    assert.equal(player.mixer.period, P.Late);
    assert.ok(play(player, 400) > 0);
});

test("track change during the intro keeps the automatic period change", () =>
{
    player.start();
    play(player, 10);
    player.changeTracks();
    play(player, 299);
    assert.equal(player.getState().period, P.Early);
    play(player, 3);
    assert.equal(player.getState().period, P.Late);
});

test("a removed track does not come back after a period change", () =>
{
    player.setTrack(G.KDA, T.Main, true);
    player.setTrack(G.KDA, T.Drums, true);
    play(player, 5);
    player.changePeriod();
    play(player, 0.5);
    player.setTrack(G.Jazz, T.Main, true);
    player.setTrack(G.KDA, T.Main, false);
    play(player, 3);
    assert.deepEqual(voices(player).map(v => [v.trackPeriod, v.trackGroup, v.trackType]), [[P.Late, G.KDA, T.Drums], [P.Late, G.Jazz, T.Main]]);
    player.clearTracks();
    assert.equal(play(player, 3), 0);
    assert.equal(voices(player).length, 0);
});

test("period change right after a track change plays only the new tracks", () =>
{
    player.changeTracks();
    play(player, 3);
    player.changeTracks();
    play(player, 0.5);
    player.changePeriod();
    play(player, 3);
    assert.equal(voices(player).length, player.getState().tracks.length);
});

test("the clock goes on while no tracks are selected", () =>
{
    play(player, 5);
    assert.equal(player.mixer.position, 0, "the clock waits for the first sound");
    player.setTrack(G.KDA, T.Main, true);
    play(player, 30);
    player.setTrack(G.KDA, T.Main, false);
    play(player, 5);
    player.setTrack(G.Jazz, T.Main, true);
    play(player, 1);
    assert.equal(reader(P.Early, G.Jazz, T.Main).position, 36 * second);
});

test("tracks added after the loop point join in sync", () =>
{
    player.setTrack(G.KDA, T.Main, true);
    play(player, 194);
    for (const { trackPeriod, trackGroup, trackType } of Tracks.all)
    {
        if (trackPeriod === P.Early) player.setTrack(trackGroup, trackType, true);
    }
    play(player, 30);
    assert.equal(voices(player).length, 30);
    play(player, 400);
    assert.equal(voices(player).length, 30);
});

test("fast switching never jumps in volume", () =>
{
    player.setTrack(G.KDA, T.Main, true);
    const voice = reader(P.Early, G.KDA, T.Main);
    let level = 0;
    for (let i = 0; i < 100; i++)
    {
        const before = voice.fadePosition;
        player.setTrack(G.KDA, T.Main, i % 3 === 0);
        assert.equal(voice.fadePosition, before);
        player.read(buffer);
        for (let s = 0; s < buffer.length; s += 2)
        {
            assert.ok(Math.abs(buffer[s] - level) < 0.001);
            level = buffer[s];
        }
    }
});

test("changing the period there and back keeps the mix", () =>
{
    player.setTrack(G.KDA, T.Main, true);
    play(player, 10);
    player.changePeriod();
    play(player, 0.3);
    player.changePeriod();
    assert.ok(play(player, 3) > 0);
    assert.equal(player.mixer.period, P.Early);
    assert.equal(player.mixer.position, Math.round(13.3 * second));
});

test("modes switch without interrupting the mix", () =>
{
    player.start();
    play(player, 130);
    const mix = names(player);
    player.setMode(PlayerMode.Manual);
    play(player, 600);
    assert.deepEqual(names(player), mix);
    assert.equal(player.getState().period, P.Early);
    player.setMode(PlayerMode.Random);
    assert.deepEqual(names(player), mix);
    play(player, 301);
    assert.equal(player.getState().period, P.Late);
});

test("leaving and re-entering the random mode during the intro still leads to music", () =>
{
    for (const moment of [20, 58, 70])
    {
        player = new Player();
        player.start();
        play(player, 10);
        player.setMode(PlayerMode.Manual);
        play(player, moment - 10);
        player.setMode(PlayerMode.Random);
        assert.ok(play(player, 80) > 0, `at ${moment} s`);
    }
});

test("start plays the intro, hands over to NoOrigin on time and can be repeated", () =>
{
    player.start();
    play(player, 56);
    assert.equal(voices(player).length, 0);
    play(player, 2);
    assert.deepEqual(names(player), [`${G.NoOrigin}:${T.Main}`]);
    assert.ok(player.getState().intro);
    play(player, 100);
    player.start();
    play(player, 3);
    assert.equal(voices(player).length, 0);
    assert.ok(player.getState().intro);
    player.start();
    player.changeTracks(); // while the old mix is still fading out
    play(player, 3);
    assert.equal(player.getState().intro, false);
    assert.equal(voices(player).length, player.getState().tracks.length);
});

test("seeking moves all voices, also behind the loop point, and does not click", () =>
{
    player.setTrack(G.KDA, T.Main, true);
    player.setTrack(G.KDA, T.Drums, true);
    play(player, 5);
    for (const [seconds, expected] of [[100, 100], [0, 0], [191, 191], [-5, 0], [1000, 192]])
    {
        player.seek(seconds);
        assert.ok(Math.abs(player.position - expected) < 0.001, "the position is known at once");
        let level = buffer.at(-1);
        for (let i = 0; i < 5; i++)
        {
            player.read(buffer);
            for (let s = 0; s < buffer.length; s += 2)
            {
                // at the very end of the loop the fake signal itself starts with a step
                assert.ok(Math.abs(buffer[s] - level) < 0.03 || expected === 192, "click");
                level = buffer[s];
            }
        }
        play(player, 2);
        assert.ok(Math.abs(player.position - (expected + 2.49) % 192) < 0.001);
        assert.equal(voices(player).length, 2);
        play(player, 1);
    }
});

test("seeking during the intro", () =>
{
    player.start();
    play(player, 5);
    player.seek(50);
    play(player, 3);
    assert.equal(voices(player).length, 0);
    assert.ok(player.getState().intro);
    play(player, 5);
    assert.deepEqual(names(player), [`${G.NoOrigin}:${T.Main}`]);
    player.seek(10); // back, when the first track has already joined
    play(player, 1);
    assert.equal(player.getState().intro, false);
    assert.ok(play(player, 40) > 0);

    player.start();
    play(player, 5);
    player.seek(120); // over the whole intro
    play(player, 1);
    assert.deepEqual(names(player), [`${G.NoOrigin}:${T.Main}`]);
    assert.equal(player.getState().intro, false);
    play(player, 65);
    assert.notEqual(player.tracksTimer, null);
});

test("seeking during a period change or before the first sound", () =>
{
    player.seek(30);
    player.setTrack(G.KDA, T.Main, true);
    play(player, 1);
    assert.ok(Math.abs(player.position - 31) < 0.02);
    player.changePeriod();
    player.seek(100);
    play(player, 2);
    assert.ok(player.position < 2);
    assert.equal(player.mixer.period, P.Late);
});

test("the slots follow the random mode", () =>
{
    const { slots: before } = player.getState();
    assert.deepEqual(before, [null, null, null]);
    player.start();
    play(player, 58);
    assert.deepEqual(player.getState().slots, [null, { group: G.NoOrigin, type: T.Main }, null]);
    play(player, 61);
    const { slots, tracks } = player.getState();
    const key = t => `${t.group}:${t.type}`;
    assert.deepEqual(slots.filter(Boolean).map(key).sort(), tracks.map(key).sort());

    player.clearTracks();
    for (const type of [T.Secondary, T.Drums]) player.setTrack(G.KDA, type, true);
    player.setTrack(G.Jazz, T.Main, true);
    player.setTrack(G.Emo, T.Main, true);
    player.setMode(PlayerMode.Random);
    assert.deepEqual(player.getState().slots.map(key), [`${G.KDA}:${T.Drums}`, `${G.Jazz}:${T.Main}`, `${G.KDA}:${T.Secondary}`]);
    assert.deepEqual(toMix([{ group: G.KDA, type: T.Secondary }]).main, { group: G.KDA, type: T.Secondary });
    player.start();
    assert.deepEqual(player.getState().slots, [null, null, null]);
});

test("random options stay valid", () =>
{
    player.setRandomOptions({ minTracksMinutes: 7 });
    assert.equal(player.randomOptions.maxTracksMinutes, 7);
    player.setRandomOptions({ maxTracksMinutes: 0 });
    assert.equal(player.randomOptions.minTracksMinutes, 1);
    assert.equal(player.randomOptions.maxTracksMinutes, 1);
});

test("random mixes contain only existing, different tracks", () =>
{
    for (let i = 0; i < 20000; i++)
    {
        const mix = tracksOf(pickRandomMix());
        assert.ok(mix.length >= 1 && mix.length <= 3);
        assert.equal(new Set(mix.map(t => `${t.group}:${t.type}`)).size, mix.length);
        for (const { group, type } of mix) assert.ok(Tracks.findTrack(P.Late, group, type));
    }
});
