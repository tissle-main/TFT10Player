// The music of the loading screen. One element for all pages, so it does not break off when the page changes.

const fadeMilliseconds = 800;

const audio = new Audio(new URL("../assets/audio/load-page.ogg", import.meta.url));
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
        const retry = () => wanted && play();
        window.addEventListener("pointerup", retry, { once: true });
        window.addEventListener("keyup", retry, { once: true });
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
