// Writes one file, see file-writer.js
self.onmessage = async ({ data: { folder, name, bytes } }) =>
{
    try
    {
        const root = await navigator.storage.getDirectory();
        const directory = await root.getDirectoryHandle(folder);
        const file = await directory.getFileHandle(name, { create: true });
        const handle = await file.createSyncAccessHandle();
        try
        {
            handle.truncate(0);
            const written = handle.write(bytes, { at: 0 });
            handle.flush();
            if (written !== bytes.length)
            {
                handle.truncate(0); // an empty file is downloaded again
                throw new Error(`${name}: only ${written} of ${bytes.length} bytes are written`);
            }
        }
        finally
        {
            handle.close();
        }
        self.postMessage({ error: null });
    }
    catch (error)
    {
        self.postMessage({ error: String(error) });
    }
};
