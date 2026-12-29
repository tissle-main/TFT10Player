// Walks through the published site in Chromium the way a user does, hosted in a subfolder like on GitHub Pages.
// node tests/smoke.mjs <published wwwroot> <base path, for example /TFT10Player/>
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "./site.mjs";

const [root, base] = process.argv.slice(2);
const site = serve(root, base);

const browser = await chromium.launch();
try
{
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 860 } }); // the arts have to move anyway
    const page = await context.newPage();

    // a direct link without the music leads to the start screen
    const newcomer = await browser.newPage();
    await newcomer.goto(`http://localhost:8080${base}Main`);
    await newcomer.getByText("Click anywhere to start").waitFor({ timeout: 60_000 });
    assert.equal(new URL(newcomer.url()).pathname, base);

    // leaving the page stops the download, and the player does not open by itself afterwards
    let downloads = 0;
    await newcomer.route("**/*.opus", async route =>
    {
        downloads++;
        await new Promise(resolve => setTimeout(resolve, 100));
        await route.continue().catch(() => { });
    });
    await newcomer.getByText("Click anywhere to start").click();
    while (downloads < 3) await newcomer.waitForTimeout(50);
    await newcomer.goBack();
    await newcomer.getByText("Click anywhere to start").waitFor();
    await newcomer.waitForTimeout(500);
    const stoppedAt = downloads;
    await newcomer.waitForTimeout(2000);
    assert.equal(downloads, stoppedAt, "the download goes on");
    assert.ok(stoppedAt < 61);
    assert.equal(new URL(newcomer.url()).pathname, base);
    await newcomer.close();

    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => message.type() === "error" && problems.push(`${message.text()} ${message.location().url}`));

    await page.goto(`http://localhost:8080${base}`);
    await page.getByText("Click anywhere to start").click();
    const play = page.getByRole("button", { name: "Start", exact: true });
    await play.waitFor({ timeout: 120_000 });

    // the music of the loading screen goes on until the player starts, and comes back on a pause
    const music = expected => page.waitForFunction(async expected => (await import("./js/background-music.js")).isPlaying() === expected, expected, { timeout: 5000 });
    await music(true);

    await page.getByRole("button", { name: "Manual" }).click();
    const card = page.locator(".group-card", { hasText: "K/DA" });
    await card.waitFor();
    assert.equal(await page.locator(".group-card").count(), 16);

    await card.getByLabel("Main").check();
    await page.locator(".tier-bronze", { hasText: "K/DA" }).waitFor();
    await card.getByLabel("Drums").check();
    await card.getByLabel("Secondary").check();
    await page.locator(".tier-prismatic", { hasText: "K/DA" }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Manual" }).getAttribute("aria-pressed"), "true");
    await page.locator(".group-card", { hasText: "Maestro" }).getByLabel("Main").check();
    await page.locator(".tier-unique", { hasText: "Maestro" }).waitFor();
    await page.locator(".group-card", { hasText: "Emo" }).getByLabel("Drums").check();
    await page.locator(".tier-bronze", { hasText: "Emo" }).waitFor();
    await page.screenshot({ path: "smoke.png" });
    await music(false);
    await page.getByRole("button", { name: "Pause" }).click();
    await music(true);
    await page.getByRole("button", { name: "Resume" }).click();
    await music(false);

    // the red bar moves with the music, and a click on it seeks
    const bar = page.getByRole("slider", { name: "Position" });
    const position = async () => Number(await bar.inputValue());
    assert.equal(await bar.getAttribute("max"), "192");
    const { width } = await bar.boundingBox();
    await bar.click({ position: { x: width / 2, y: 7 } });
    await page.waitForFunction(() => Math.abs(document.querySelector(".seek-bar").value - 96) < 5);
    const before = await position();
    await page.waitForTimeout(2000);
    const passed = await position() - before;
    assert.ok(passed > 1 && passed < 4, `${passed} s of music in 2 s`);

    // the thumb is dragged away and dropped where it was: the bar has to go on
    const box = await bar.boundingBox();
    const thumb = box.x + 7 + (box.width - 14) * await position() / 192;
    await page.mouse.move(thumb, box.y + 7);
    await page.mouse.down();
    await page.mouse.move(thumb + 100, box.y + 7, { steps: 5 });
    const held = await position();
    await page.waitForTimeout(600);
    assert.equal(await position(), held, "the music moves the thumb while it is held");
    await page.evaluate(() => window.addEventListener("change", event => event.stopImmediatePropagation(), { capture: true, once: true }));
    await page.mouse.up();
    await page.waitForTimeout(300);
    const dropped = await position();
    await page.waitForTimeout(1000);
    assert.ok(await position() > dropped, "the bar is stuck");

    await page.getByRole("button", { name: "Delete Downloaded Music" }).hover();
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#delete-music-tip")).opacity === "1");

    await page.getByRole("button", { name: "Random Tracks" }).click();
    await page.getByRole("button", { name: "Late" }).click();
    await page.locator("button[aria-pressed=true]", { hasText: "Late" }).waitFor();
    await page.getByRole("button", { name: "Random", exact: true }).click();
    await page.getByText("Change tracks every").waitFor();

    // the arts: one column per track, a change leaves only the new ones
    const columns = () => page.evaluate(() => [...document.querySelectorAll(".stage-panel")].map(panel =>
    {
        const art = panel.querySelector(".stage-art");
        const { left, width } = panel.getBoundingClientRect();
        return { left, width, art: art === null ? "none" : art.naturalWidth };
    }));
    let animated = 0;
    for (let i = 0; i < 6; i++)
    {
        // counts the frames in which a panel is only partly open
        await page.evaluate(() =>
        {
            window.partial = 0;
            const end = performance.now() + 3000;
            const watch = () =>
            {
                const widths = [...document.querySelectorAll(".stage-panel")].map(panel => [panel.getBoundingClientRect().width, Number(panel.style.getPropertyValue("--size")) * innerWidth]);
                window.partial += widths.some(([now, final]) => now > 1 && now < final - 1);
                if (performance.now() < end) requestAnimationFrame(watch);
            };
            watch();
        });
        await page.getByRole("button", { name: "Random Tracks" }).click();
        await page.waitForTimeout(i === 4 ? 200 : 3200); // once in the middle of the animation
        if (i === 4) continue;
        const frames = await page.evaluate(() => window.partial);
        console.log(`left: ${frames} frames of the animation`);
        animated += frames > 5;
        const now = (await columns()).sort((a, b) => a.left - b.left);
        assert.ok(now.length >= 1 && now.length <= 3, JSON.stringify([now, problems]));
        now.forEach((column, n) =>
        {
            assert.ok(Math.abs(column.left - 1280 / now.length * n) < 1 && Math.abs(column.width - 1280 / now.length) < 1, JSON.stringify(now));
            assert.ok(column.art >= 1280, "an art has not loaded");
        });
        console.log(JSON.stringify(now));
    }

    assert.equal(await page.evaluate(async () =>
    {
        const image = new Image();
        image.src = "assets/art/NoOrigin.jpg";
        await image.decode();
        return image.naturalWidth;
    }), 1920);

    const opacity = expected => page.waitForFunction(expected => ["aside", ".grid:has(> .group-card)"].every(part => getComputedStyle(document.querySelector(part)).opacity === expected), expected);
    assert.ok(animated >= 3, `only ${animated} changes were animated`);

    // the cards are over the arts and show what plays
    assert.equal(await page.locator(".group-card").count(), 16);
    assert.equal(await page.locator(".group-card:has(input:checked)").count(), (await columns()).length);
    await page.mouse.move(700, 310);
    await opacity("1");
    await page.screenshot({ path: "smoke-random-cards.png" });

    // the controls hide while nobody touches the mouse, and come back
    await page.mouse.move(100, 300); // even with the mouse left on them
    await page.waitForTimeout(3000);
    await opacity("0");
    const labels = await page.evaluate(() => [...document.querySelectorAll(".stage-label")].map(label => [label.textContent.trim(), getComputedStyle(label).opacity, getComputedStyle(label.querySelector(".group-icon")).backgroundImage]));
    const names = await page.evaluate(() => [...document.querySelectorAll(".group-card:has(input:checked) h2")].map(name => name.textContent));
    assert.deepEqual(labels.map(([name]) => name).sort(), names.sort());
    assert.ok(labels.every(([, visible, icon]) => visible === "1" && icon !== "none"), JSON.stringify(labels));
    await page.mouse.move(700, 300);
    await page.waitForTimeout(3000);
    await opacity("0");
    await page.screenshot({ path: "smoke-random.png" });
    await page.mouse.move(720, 320);
    await opacity("1");

    // on a wide screen they stay at the edges
    await page.setViewportSize({ width: 1920, height: 950 });
    const edges = await page.evaluate(() => [document.querySelector("aside").getBoundingClientRect().left, innerWidth - document.querySelector(".seek-bar").closest(".over-stage").getBoundingClientRect().right]);
    assert.ok(edges.every(edge => edge < 20), `left edges: ${edges}`);

    // the random mode is the tallest one
    for (const [width, height] of [[1920, 950], [1366, 650], [1280, 600], [1024, 690], [768, 950]])
    {
        await page.setViewportSize({ width, height });
        const overflow = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        assert.ok(overflow <= 0, `${width}x${height} needs scrolling: ${overflow} px`);
    }

    // on a phone the arts are rows of the full width, and the names fit
    await page.setViewportSize({ width: 390, height: 844 });
    for (let i = 0; i < 3; i++)
    {
        await page.mouse.move(100, 100 + i);
        await page.getByRole("button", { name: "Random Tracks" }).click();
        await page.waitForTimeout(3500);
        const rows = await page.evaluate(() => [...document.querySelectorAll(".stage-panel")].map(panel =>
        {
            const { top, height, width } = panel.getBoundingClientRect();
            const label = panel.querySelector(".stage-label").getBoundingClientRect();
            return { top, height, width, labelTop: label.top - top, labelWidth: label.width, visible: getComputedStyle(panel.querySelector(".stage-label")).opacity };
        }).sort((a, b) => a.top - b.top));
        rows.forEach((row, n) => assert.ok(
            Math.abs(row.top - 844 / rows.length * n) < 1 && Math.abs(row.height - 844 / rows.length) < 1 && row.width >= 390
            && Math.abs(row.labelTop) < 1 && row.labelWidth <= 390 && row.visible === "1", JSON.stringify(rows)));
        console.log(`left: ${rows.length} rows`);
    }

    // a direct link: 404.html hands over to the router, and the tracks are already in the browser
    await page.goto(`http://localhost:8080${base}Main`);
    await play.waitFor({ timeout: 60_000 });
    await play.click();
    await music(false);

    // the second tab still says why it does not work
    const second = await context.newPage();
    await second.goto(`http://localhost:8080${base}Main`);
    await second.getByText("only one tab at a time").waitFor({ timeout: 60_000 });
    await second.close();

    // the volume is kept, and deleting never finds the files locked
    await page.setViewportSize({ width: 1280, height: 860 });
    const volume = page.getByRole("slider", { name: "Volume" });
    await volume.fill("0.2");
    for (let i = 0; i < 3; i++)
    {
        await page.getByRole("button", { name: "Delete Downloaded Music" }).click();
        await page.getByText("Click anywhere to start").click({ timeout: 10_000 });
        await play.waitFor({ timeout: 120_000 });
        assert.equal(await volume.inputValue(), "0.2");
        await play.click(); // the files are in use when they are deleted the next time
        await music(false);
    }
    await page.reload();
    await play.waitFor({ timeout: 60_000 });
    assert.equal(await volume.inputValue(), "0.2");

    // only the damaged, cut and updated tracks are downloaded again
    const track = "Early_KDA_Main.opus";
    const toStart = async () =>
    {
        await page.goto(`http://localhost:8080${base}`);
        await page.getByText("Click anywhere to start").waitFor();
        site.sent.length = 0;
    };
    const damage = how => page.evaluate(async ([track, how]) =>
    {
        const directory = await (await navigator.storage.getDirectory()).getDirectoryHandle("Tracks");
        const handle = await directory.getFileHandle(track);
        const bytes = new Uint8Array(await (await handle.getFile()).arrayBuffer());
        if (how === "bit") bytes[bytes.length >> 1] ^= 1;
        if (how === "start") bytes.fill(0, 0, 100);
        const writable = await handle.createWritable();
        await writable.write(how === "cut" ? bytes.subarray(0, bytes.length >> 1) : bytes);
        await writable.close();
    }, [track, how]);
    const startAndExpect = async (expected, why) =>
    {
        await page.getByText("Click anywhere to start").click();
        await play.waitFor({ timeout: 60_000 });
        assert.deepEqual(site.sent, expected, why);
    };
    await toStart();
    assert.equal(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("tracks"))).length), 61);
    await startAndExpect([], "nothing has changed");
    await toStart();
    await damage("cut");
    await startAndExpect([track], "the file is cut");
    await toStart();
    await page.evaluate(track =>
    {
        const saved = JSON.parse(localStorage.getItem("tracks"));
        saved[track].hash = "sha256-old";
        localStorage.setItem("tracks", JSON.stringify(saved));
    }, track);
    await startAndExpect([track], "there is a new version");
    await toStart();
    await damage("bit");
    await page.evaluate(() => localStorage.removeItem("tracks"));
    await startAndExpect([track], "files of the version without hashes are read once");
    await toStart();
    await damage("start");
    await page.goto(`http://localhost:8080${base}Main`);
    await page.waitForURL("**/Load?repair=true");
    await play.waitFor({ timeout: 60_000 });
    assert.deepEqual(site.sent, [track], "the player could not open the file");

    // a cut track is noticed also by a direct link
    await toStart();
    await damage("cut");
    await page.goto(`http://localhost:8080${base}Main`);
    await page.waitForURL("**/Load?repair=true");
    await play.waitFor({ timeout: 60_000 });
    assert.deepEqual(site.sent, [track], "a direct link and a cut file");

    // the choice of the user is kept, but the music waits for a click
    await page.getByRole("button", { name: "Manual" }).click();
    await page.getByRole("button", { name: "Clear Selection" }).click();
    await card.getByLabel("Main").check();
    await card.getByLabel("Secondary").check();
    await page.getByRole("button", { name: "Late" }).click();
    await page.locator("button[aria-pressed=true]", { hasText: "Late" }).waitFor();
    await page.reload();
    await play.waitFor({ timeout: 60_000 });
    for (const name of ["Manual", "Late"]) assert.equal(await page.getByRole("button", { name }).getAttribute("aria-pressed"), "true", name);
    assert.equal(await page.locator(".group-card input:checked").count(), 2);
    await music(true);
    await page.waitForTimeout(1000);
    assert.equal(await position(), 0, "it plays by itself");
    await play.click();
    await page.waitForFunction(() => document.querySelector(".seek-bar").value > 10); // 4 bars of Late
    assert.equal(await page.locator("button[aria-pressed=true]", { hasText: "Late" }).count(), 1, "the restart has changed the period");
    await page.getByRole("button", { name: "Random", exact: true }).click();
    await page.getByLabel("Max minutes").first().fill("3");
    await page.getByLabel("Max minutes").first().press("Enter");
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("player")).randomOptions.maxTracksMinutes === 3);
    await page.reload();
    await play.waitFor({ timeout: 60_000 });
    assert.equal(await page.getByLabel("Max minutes").first().inputValue(), "3");
    assert.equal(await page.locator(".group-card input:checked").count(), 0, "the random mix is not kept");

    // a track that comes with an error is not saved
    await toStart();
    await damage("cut");
    site.broken = track;
    await page.getByText("Click anywhere to start").click();
    await page.getByText("could not be downloaded without errors").waitFor({ timeout: 60_000 });
    site.broken = "";
    await page.getByRole("button", { name: "Retry" }).click();
    await play.waitFor({ timeout: 60_000 });
    assert.deepEqual(site.sent, [track, track, track]);

    // a command that fails is not silent: the player starts again, and if it does not help, says so
    await page.evaluate(async () => (await import("./js/main.js")).send("setRandomOptions", { minTracksMinutes: 1n }));
    await page.waitForURL("**/Load?repair=true");
    await play.waitFor({ timeout: 60_000 });
    await page.evaluate(async () => (await import("./js/main.js")).send("setRandomOptions", { minTracksMinutes: 1n }));
    await page.getByRole("alert").getByText("Reload the page.").waitFor({ timeout: 10_000 });
    problems.length = 0;

    // without the server everything works from the browser: the site, the music, the arts and the sound of the start
    await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === "activated" && navigator.serviceWorker.controller !== null);
    site.goOffline();
    const known = problems.length;
    await page.goto(`http://localhost:8080${base}`);
    await page.getByText("Click anywhere to start").click();
    await play.waitFor({ timeout: 60_000 });
    await music(true);
    await page.getByRole("button", { name: "Random Tracks" }).click();
    await music(false);
    await page.locator(".stage-art").first().waitFor();
    await page.waitForFunction(() => Number(document.querySelector(".seek-bar").value) > 2);
    for (const image of ["icon.svg", "assets/icons/NoOrigin.svg", "assets/icons/KDA.png", "assets/art/NoOrigin.jpg", "assets/art/ahri-wide.jpg", "assets/art/bard.png"])
    {
        assert.ok(await page.evaluate(url => new Promise(resolve =>
        {
            const picture = new Image();
            picture.onload = () => resolve(true);
            picture.onerror = () => resolve(false);
            picture.src = url;
        }), image), `${image} is not available offline`);
    }
    await page.screenshot({ path: "smoke-offline.png" });
    console.log("Offline:", JSON.stringify(problems.splice(known)));
    site.offline = false;

    const important = problems.filter(problem => !(problem.includes("404") && problem.includes(`${base}Main`)));
    assert.deepEqual(important, []);
    console.log("The site works");
}
finally
{
    await browser.close();
    site.close();
}
