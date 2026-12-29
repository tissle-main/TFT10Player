// Run from the repository root: node --test tests/*.test.js   (Node 22+)
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const www = "../TFT10Player.BlazorWASM/wwwroot/";
const { OpusFile } = await import(www + "js/audio/opus-file.js");
const { OpusState } = await import(www + "js/audio/opus-decoders.js");
const { Tracks } = await import(www + "js/audio/tracks/tracks.js");
const folder = fileURLToPath(new URL(www + "assets/tracks/", import.meta.url));

/** Replaces FileSystemSyncAccessHandle */
function open(name)
{
    const file = fs.openSync(folder + name);
    return new OpusFile({
        getSize: () => fs.fstatSync(file).size,
        read: (bytes, { at }) => fs.readSync(file, bytes, 0, bytes.length, at),
        close: () => fs.closeSync(file)
    });
}

function readAll(reader, chunk)
{
    const sound = new Float32Array(reader.count);
    reader.position = 0;
    for (let i = 0; i < sound.length; i += chunk)
    {
        reader.read(sound.subarray(i, i + chunk));
    }
    return sound;
}

before(() => OpusState.init());

test("all tracks open and are long enough to loop", async () =>
{
    await Tracks.init(async name => open(name));
    assert.equal(Tracks.all.length, 60);
    for (const { trackPeriod, reader } of Tracks.all)
    {
        const tail = (reader.count - Tracks.loopStart(trackPeriod)) / 96000;
        assert.ok(tail > 5 && tail < 25, `tail is ${tail} s`);
    }
});

test("a cut file does not open", () =>
{
    const bytes = fs.readFileSync(folder + "Early_KDA_Main.opus");
    const handle = length => ({ getSize: () => length, read: buffer => bytes.copy(buffer, 0, 0, length), close() { } });
    assert.ok(new OpusFile(handle(bytes.length)).packetCount > 0);
    const lengths = [10, 60, 5000, bytes.length - 1];
    for (let i = 1; i < 200; i++) lengths.push(Math.floor(bytes.length * i / 200));
    for (let page = bytes.indexOf("OggS", 1); page !== -1; page = bytes.indexOf("OggS", page + 1)) lengths.push(page); // exactly between the pages
    for (const length of lengths)
    {
        assert.throws(() => new OpusFile(handle(length)), `${length} of ${bytes.length}`);
    }
});

test("the result does not depend on the size of the chunks", () =>
{
    const file = open("Start.opus");
    const expected = readAll(file.createReader(), file.count);
    assert.ok(Math.max(...expected.subarray(960000, 1056000)) > 0.01);
    assert.deepEqual(readAll(file.createReader(), 9602), expected);
    file.dispose();
});

test("jumping to a position gives the same sound as playing up to it", () =>
{
    const file = open("Early_KDA_Main.opus");
    const sound = readAll(file.createReader(), 96000);
    const reader = file.createReader();
    const buffer = new Float32Array(9600);
    for (const position of [0, 2, 1918, 96000 * 7 + 1234, 96000 * 100, file.count - 5000, 0])
    {
        reader.position = position;
        reader.read(buffer);
        let error = 0;
        for (let i = 0; i < buffer.length; i++)
        {
            error = Math.max(error, Math.abs(buffer[i] - (sound[position + i] ?? 0)));
        }
        assert.ok(error < 0.001, `error ${error} at ${position}`);
        assert.equal(reader.position, Math.min(position + buffer.length, file.count));
    }
    file.dispose();
});

test("two readers of one file do not affect each other", () =>
{
    const file = open("Start.opus");
    const expected = readAll(file.createReader(), 9600);
    const a = file.createReader();
    const b = file.createReader();
    b.position = 96000;
    const partA = new Float32Array(9600);
    const partB = new Float32Array(9600);
    for (let i = 0; i < 5; i++)
    {
        a.read(partA);
        b.read(partB);
    }
    assert.deepEqual(partA, expected.slice(38400, 48000));
    assert.ok(partB.every((v, i) => Math.abs(v - expected[134400 + i]) < 0.001));
    file.dispose();
});
