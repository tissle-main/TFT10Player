// Walks through the published site in Chromium the way a user does, hosted in a subfolder like on GitHub Pages.
// node tests/smoke.mjs <published wwwroot> <base path, for example /TFT10Player/>
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const [root, base] = process.argv.slice(2);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer((request, response) =>
{
    const url = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    let file = url.startsWith(base) ? path.join(root, url.slice(base.length) || "index.html") : "";
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory())
    {
        response.statusCode = 404;
        file = path.join(root, "404.html");
    }
    response.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
    fs.createReadStream(file).pipe(response);
}).listen(8080);

const browser = await chromium.launch();
try
{
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => message.type() === "error" && problems.push(`${message.text()} ${message.location().url}`));

    await page.goto(`http://localhost:8080${base}`);
    assert.equal(await page.getByRole("link", { name: "TFT Music Mixer" }).getAttribute("href"), "https://tftmixer.officiallysp.net/");
    await page.getByText("Inspired by").click(); // a click on the window must not start the player
    await page.getByText("Click anywhere to start").click();
    const card = page.locator(".group-card", { hasText: "K/DA" });
    await card.waitFor({ timeout: 120_000 });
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

    await page.getByRole("button", { name: "Random Tracks" }).click();
    await page.getByRole("button", { name: "Late" }).click();
    await page.locator("button[aria-pressed=true]", { hasText: "Late" }).waitFor();
    await page.getByRole("button", { name: "Random", exact: true }).click();
    await page.getByText("Change tracks every").waitFor();

    // the random mode is the tallest one
    for (const [width, height] of [[1920, 950], [1366, 650], [1280, 600], [1024, 690], [768, 950]])
    {
        await page.setViewportSize({ width, height });
        const overflow = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        assert.ok(overflow <= 0, `${width}x${height} needs scrolling: ${overflow} px`);
    }

    // a direct link: 404.html hands over to the router, and the tracks are already in the browser
    await page.goto(`http://localhost:8080${base}Main`);
    await card.waitFor({ timeout: 60_000 });

    const important = problems.filter(problem => !(problem.includes("404") && problem.includes(`${base}Main`)));
    assert.deepEqual(important, []);
    console.log("The site works");
}
finally
{
    await browser.close();
    server.close();
}
