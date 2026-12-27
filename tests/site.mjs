// The published site in a subfolder, like on GitHub Pages
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

/**
 * @param {string} root published wwwroot
 * @param {string} base for example /TFT10Player/
 */
export function serve(root, base)
{
    const site = {
        offline: false,
        broken: "", // a track that is sent with an error
        sent: [], // names of the tracks
        goOffline()
        {
            site.offline = true;
            server.closeAllConnections();
        },
        close: () => server.close()
    };
    const server = http.createServer((request, response) =>
    {
        if (site.offline)
        {
            request.socket.destroy();
            return;
        }
        const url = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
        let file = url.startsWith(base) ? path.join(root, url.slice(base.length) || "index.html") : "";
        if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        {
            response.statusCode = 404;
            file = path.join(root, "404.html");
        }
        response.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
        if (file.endsWith(".opus"))
        {
            site.sent.push(path.basename(file));
            if (site.sent.at(-1) === site.broken)
            {
                const bytes = fs.readFileSync(file);
                bytes[bytes.length >> 1] ^= 1;
                response.end(bytes);
                return;
            }
        }
        fs.createReadStream(file).pipe(response);
    }).listen(8080);
    return site;
}
