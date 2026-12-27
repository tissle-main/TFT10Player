// The music of the loading screen. One element for all pages, so it does not break off when the page changes.

const fadeMilliseconds = 800;

const audio = new Audio();
// Safari before 18.4 does not play Ogg. The service worker does not keep the MP3, so there it is not heard offline.
const type = audio.canPlayType('audio/ogg; codecs="vorbis"') === "" ? "mp3" : "ogg";
audio.src = new URL(`../assets/audio/load-page.${type}`, import.meta.url);
audio.loop = true;

let wanted = false;
let volume = 1;
let level = 0; // of the fade, 0..1
let timer = 0;

/** @param {boolean} playing */
export function setPlaying(playing)
{
    if (playing === wanted)
    {
        return;
    }
    wanted = playing;
    if (wanted)
    {
        play();
    }
    startFade();
}

/** @param {number} value 0..1 */
export function setVolume(value)
{
    volume = value;
    audio.volume = level * volume;
}

export function isPlaying()
{
    return !audio.paused;
}

async function play()
{
    try
    {
        await audio.play();
    }
    catch
    {
        // The browser allows sound only after a click: after a reload of the page there has been none yet
        const abort = new AbortController();
        const retry = () =>
        {
            abort.abort();
            if (wanted)
            {
                level = 0; // that click may be the one that starts the player, so begin quietly
                play();
                startFade();
            }
        };
        window.addEventListener("pointerup", retry, { signal: abort.signal });
        window.addEventListener("keyup", retry, { signal: abort.signal });
    }
}

function startFade()
{
    clearInterval(timer);
    let last = performance.now();
    timer = setInterval(() =>
    {
        const now = performance.now();
        const step = (now - last) / fadeMilliseconds;
        last = now;
        level = Math.max(0, Math.min(1, level + (wanted ? step : -step)));
        audio.volume = level * volume;
        if (level === (wanted ? 1 : 0))
        {
            clearInterval(timer);
            if (!wanted)
            {
                audio.pause();
            }
        }
    }, 30);
}
