// Hashes of the tracks: the expected ones from the build, the ones that were saved, and of the files themselves

const storageKey = "tracks";

/**
 * The build lists the hashes of all files of the site for the service worker.
 * @returns {Promise<Record<string, string> | null>} path on the server -> hash, null without the network
 */
export async function loadExpected()
{
    try
    {
        const response = await fetch("service-worker-assets.js", { cache: "no-cache", signal: AbortSignal.timeout(10_000) });
        const text = await response.text();
        const { assets } = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
        return Object.fromEntries(assets.filter(({ url }) => url.endsWith(".opus")).map(({ url, hash }) => [url, hash]));
    }
    catch (error)
    {
        console.info("The hashes of the tracks are not available:", String(error));
        return null;
    }
}

/** @returns {Record<string, { hash: string, size: number }>} file name -> what was saved */
export function loadSaved()
{
    try
    {
        return JSON.parse(localStorage.getItem(storageKey)) ?? {};
    }
    catch
    {
        return {}; // then the files themselves are checked
    }
}

export function saveSaved(saved)
{
    try
    {
        localStorage.setItem(storageKey, JSON.stringify(saved));
    }
    catch
    {
        // the storage is forbidden in the settings of the browser
    }
}

/** @param {Uint8Array} bytes */
export async function hash(bytes)
{
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return `sha256-${btoa(String.fromCharCode(...digest))}`;
}

/** @param {string} name of a file in OPFS */
export async function hashFile(name)
{
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle("Tracks");
    const file = await (await directory.getFileHandle(name)).getFile();
    return hash(await file.arrayBuffer());
}
