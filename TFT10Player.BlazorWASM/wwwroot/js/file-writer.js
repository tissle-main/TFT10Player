/**
 * Replaces the whole file in OPFS
 * @param {string} folder has to exist
 * @param {string} name
 * @param {Uint8Array} bytes
 */
export async function write(folder, name, bytes)
{
    if (!("createWritable" in FileSystemFileHandle.prototype))
    {
        await writeInWorker(folder, name, bytes);
        return;
    }
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle(folder);
    const file = await directory.getFileHandle(name, { create: true });
    const stream = await file.createWritable();
    try
    {
        await stream.write(bytes);
    }
    catch (error)
    {
        await stream.abort().catch(() => { });
        throw error;
    }
    await stream.close();
}

/** Safari before 26 can write files only in a worker */
function writeInWorker(folder, name, bytes)
{
    const worker = new Worker(new URL("./file-writer-worker.js", import.meta.url), { type: "module" });
    return new Promise((resolve, reject) =>
    {
        worker.onmessage = ({ data }) => data.error === null ? resolve() : reject(new Error(data.error));
        worker.onerror = event => reject(new Error(event.message ?? "The file has not been written"));
        worker.postMessage({ folder, name, bytes });
    }).finally(() => worker.terminate());
}
