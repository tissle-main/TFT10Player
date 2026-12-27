/**
 * Resolves when the images can be shown without a delay. A broken or a slow one does not hold the others.
 * @param {string[]} urls
 */
export async function loadImages(urls)
{
    const load = async url =>
    {
        const image = new Image();
        image.src = url;
        await image.decode().catch(() => { });
    };
    const timeout = new Promise(resolve => setTimeout(resolve, 3000));
    await Promise.race([Promise.all(urls.map(load)), timeout]);
}

/**
 * Sets the class "idle" on the element while the user does nothing
 * @param {HTMLElement} element
 * @returns {{ stop(): void }}
 */
export function watchIdle(element, milliseconds = 3000)
{
    const abort = new AbortController();
    let timer = 0;
    const wake = () =>
    {
        element.classList.remove("idle");
        clearTimeout(timer);
        timer = setTimeout(() => element.classList.add("idle"), milliseconds);
    };
    for (const type of ["pointermove", "pointerdown", "keydown", "focusin", "wheel", "scroll"])
    {
        window.addEventListener(type, wake, { signal: abort.signal, passive: true });
    }
    wake();
    return {
        stop()
        {
            abort.abort();
            clearTimeout(timer);
        }
    };
}
