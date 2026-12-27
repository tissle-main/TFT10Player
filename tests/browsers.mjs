// The main things in the browsers other than Chromium, see smoke.mjs for the rest.
// node tests/browsers.mjs <published wwwroot> <base path, for example /TFT10Player/> <firefox or webkit> [old]
// "old" takes away what Safari did not have before version 26
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import playwright from "playwright";
import { serve } from "./site.mjs";

const [root, base, engine, age] = process.argv.slice(2);
const name = age === undefined ? engine : `${age}-${engine}`;
const site = serve(root, base);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "profile-")); // private windows have no storage for the music
const context = await playwright[engine].launchPersistentContext(profile, { viewport: { width: 1280, height: 860 } });
if (age === "old")
{
    await context.addInitScript(() =>
    {
        delete FileSystemFileHandle.prototype.createWritable;
        delete window.FileSystemWritableFileStream;
        const canPlayType = HTMLMediaElement.prototype.canPlayType;
        HTMLMediaElement.prototype.canPlayType = function (type)
        {
            return type.includes("ogg") ? "" : canPlayType.call(this, type);
        };
    });
}
const page = await context.newPage();
page.on("pageerror", error => console.log(`${name}: page error: ${error.message}`));
page.on("console", message => ["error", "warning"].includes(message.type()) && console.log(`${name}: ${message.text()} ${message.location().url}`));
page.setDefaultTimeout(60_000);
const step = text => console.log(`${name}: ${text}`);
try
{
    const start = page.getByRole("button", { name: "Start", exact: true });
    const plays = async () =>
    {
        await page.waitForFunction(() => Number(document.querySelector(".seek-bar")?.value) > 0);
        const position = () => page.evaluate(() => Number(document.querySelector(".seek-bar").value));
        const before = await position();
        await page.waitForTimeout(3000);
        const passed = await position() - before;
        assert.ok(passed > 1.5 && passed < 4.5, `${passed} s of music in 3 s`);
    };

    await page.goto(`http://localhost:8080${base}`);
    await page.getByText("Click anywhere to start").click();
    await start.waitFor({ timeout: 180_000 });
    assert.equal(site.sent.length, 61);
    step("the music is downloaded");
    await page.waitForFunction(async () => (await import("./js/background-music.js")).isPlaying());
    const [file] = await page.evaluate(() => performance.getEntriesByType("resource").map(({ name }) => name).filter(name => name.includes("load-page.") && !name.endsWith(".jpg")));
    step(`the loading screen has music: ${file}`);

    await start.click();
    await page.getByRole("button", { name: "Random Tracks" }).click();
    await plays();
    await page.locator(".stage-art").first().waitFor();
    step("the random mode plays");

    await page.mouse.move(600, 400); // the controls are hidden by now
    await page.mouse.move(620, 420);
    await page.getByRole("button", { name: "Manual" }).click();
    await page.getByRole("button", { name: "Clear Selection" }).click();
    await page.locator(".group-card", { hasText: "K/DA" }).getByLabel("Main").check();
    await page.locator(".tier-bronze", { hasText: "K/DA" }).waitFor();
    await page.screenshot({ path: `smoke-${name}.png` });
    step("the manual mode works");

    const second = await context.newPage();
    await second.goto(`http://localhost:8080${base}Main`);
    await second.getByText("only one tab at a time").waitFor();
    await second.close();
    step("the second tab says why it does not work");

    await page.goto(`http://localhost:8080${base}`);
    await page.getByText("Click anywhere to start").click();
    await start.waitFor();
    assert.equal(site.sent.length, 61, "the music is downloaded again");
    step("the music is kept");

    await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === "activated" && navigator.serviceWorker.controller !== null);
    site.goOffline();
    await page.goto(`http://localhost:8080${base}`);
    await page.getByText("Click anywhere to start").click();
    await start.waitFor();
    await start.click();
    await page.getByRole("button", { name: "Random Tracks" }).click();
    await plays();
    site.offline = false;
    step("works offline");

    await page.mouse.move(600, 400);
    await page.mouse.move(620, 420);
    await page.getByRole("button", { name: "Delete Downloaded Music" }).click();
    await page.getByText("Click anywhere to start").waitFor();
    step("the music is deleted");
}
catch (error)
{
    await page.screenshot({ path: `smoke-${name}.png` }).catch(() => { });
    console.log(`${name}: at ${page.url()}: ${await page.locator("body").innerText().catch(() => "")}`.slice(0, 1500));
    throw error;
}
finally
{
    await context.close();
    site.close();
}
