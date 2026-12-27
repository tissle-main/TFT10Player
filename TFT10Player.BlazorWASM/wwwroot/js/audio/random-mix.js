import { TrackGroup } from "./tracks/track-group.js";
import { TrackType } from "./tracks/track-type.js";

/** @typedef {{ group: number, type: number }} TrackId */
/** @typedef {{ value: TrackId | null }} Slot */
/** @typedef {{ drums: TrackId | null, main: TrackId | null, secondary: TrackId | null }} Mix */

const allGroups = Object.values(TrackGroup);

/**
 * Random mix. At least one of the slots is taken.
 * The main and the secondary slot can hold both main and secondary tracks of a group.
 * @returns {Mix}
 */
export function pickRandomMix()
{
    const main = { value: null };
    const drums = { value: null };
    const secondary = { value: null };

    addRandomGroup(main, drums, secondary);
    addRandomGroup(main, drums, secondary);
    addRandomGroup(main, drums, secondary);
    addNoOrigin(main, secondary);

    return { drums: drums.value, main: main.value, secondary: secondary.value };
}

/** @param {Mix} mix */
export function tracksOf({ drums, main, secondary })
{
    return [main, drums, secondary].filter(track => track !== null);
}

/**
 * Put tracks that were chosen by hand into the slots. What does not fit is left out.
 * @param {TrackId[]} tracks
 * @returns {Mix}
 */
export function toMix(tracks)
{
    const rest = [...tracks];
    const take = (...types) =>
    {
        const index = rest.findIndex(track => types.includes(track.type));
        return index === -1 ? null : rest.splice(index, 1)[0];
    };
    const drums = take(TrackType.Drums);
    const main = take(TrackType.Main) ?? take(TrackType.Secondary);
    const secondary = take(TrackType.Secondary) ?? take(TrackType.Main);
    return { drums, main, secondary };
}

/**
 * @param {Slot} mainSlot
 * @param {Slot} drumsSlot
 * @param {Slot} secondarySlot
 */
function addRandomGroup(mainSlot, drumsSlot, secondarySlot)
{
    const group = allGroups[Math.floor(Math.random() * allGroups.length)];

    const main = mainSlot.value;
    const drums = drumsSlot.value;
    const secondary = secondarySlot.value;

    if ((main?.group === group) || (drums?.group === group) || (secondary?.group === group))
    {
        return;
    }

    switch (group)
    {
        case TrackGroup.None:
        case TrackGroup.NoOrigin:
            break;
        case TrackGroup.Jazz:
        case TrackGroup.Maestro:
        case TrackGroup.Hyperpop:
            if ([TrackGroup.Jazz, TrackGroup.Maestro, TrackGroup.Hyperpop].includes(main?.group)) break;
            if ([TrackGroup.Jazz, TrackGroup.Maestro, TrackGroup.Hyperpop].includes(secondary?.group)) break;

            if (!main && !secondary)
            {
                switch (Math.floor(Math.random() * 2))
                {
                    case 0: mainSlot.value = { group, type: TrackType.Main }; break;
                    case 1: secondarySlot.value = { group, type: TrackType.Main }; break;
                }
                break;
            }
            if (!main) { mainSlot.value = { group, type: TrackType.Main }; break; }
            if (!secondary) { secondarySlot.value = { group, type: TrackType.Main }; break; }
            if (main?.group === drums?.group && drums?.group === secondary?.group)
            {
                switch (Math.floor(Math.random() * 2))
                {
                    case 0: mainSlot.value = { group, type: TrackType.Main }; break;
                    case 1: secondarySlot.value = { group, type: TrackType.Main }; break;
                }
                break;
            }
            if (main?.group === drums?.group) { mainSlot.value = { group, type: TrackType.Main }; break; }
            if (drums?.group === secondary?.group) { secondarySlot.value = { group, type: TrackType.Main }; break; }
            break;

        case TrackGroup.ILLBeats:
        case TrackGroup.MixMaster:
            if (!drumsSlot.value) { drumsSlot.value = { group, type: TrackType.Drums }; break; }
            if (drumsSlot.value.group === main?.group || drumsSlot.value.group === secondary?.group)
            {
                drumsSlot.value = { group, type: TrackType.Drums };
                break;
            }
            break;

        case TrackGroup.Country:
        case TrackGroup.Punk:
        case TrackGroup.EDM:
        case TrackGroup.Emo:
        case TrackGroup.Disco:
        case TrackGroup.EightBit:
            if (!main && !drums && !secondary)
            {
                switch (Math.floor(Math.random() * 2))
                {
                    case 0:
                        mainSlot.value = { group, type: TrackType.Main };
                        drumsSlot.value = { group, type: TrackType.Drums };
                        break;
                    case 1:
                        secondarySlot.value = { group, type: TrackType.Main };
                        drumsSlot.value = { group, type: TrackType.Drums };
                        break;
                }
                break;
            }
            if (!main && !drums) { mainSlot.value = { group, type: TrackType.Main }; drumsSlot.value = { group, type: TrackType.Drums }; break; }
            if (!secondary && !drums) { secondarySlot.value = { group, type: TrackType.Main }; drumsSlot.value = { group, type: TrackType.Drums }; break; }
            if (!main && !secondary)
            {
                switch (Math.floor(Math.random() * 2))
                {
                    case 0: mainSlot.value = { group, type: TrackType.Main }; break;
                    case 1: secondarySlot.value = { group, type: TrackType.Main }; break;
                }
                break;
            }
            if (!main) { mainSlot.value = { group, type: TrackType.Main }; break; }
            if (!drums) { drumsSlot.value = { group, type: TrackType.Drums }; break; }
            if (!secondary) { secondarySlot.value = { group, type: TrackType.Main }; break; }
            if (main?.group === drums?.group && drums?.group === secondary?.group)
            {
                switch (Math.floor(Math.random() * 5))
                {
                    case 0: mainSlot.value = { group, type: TrackType.Main }; drumsSlot.value = { group, type: TrackType.Drums }; break;
                    case 1: secondarySlot.value = { group, type: TrackType.Main }; drumsSlot.value = { group, type: TrackType.Drums }; break;
                    case 2: mainSlot.value = { group, type: TrackType.Main }; break;
                    case 3: drumsSlot.value = { group, type: TrackType.Drums }; break;
                    case 4: secondarySlot.value = { group, type: TrackType.Main }; break;
                }
                break;
            }
            if (main?.group === drums?.group) { switch (Math.floor(Math.random() * 2)) { case 0: mainSlot.value = { group, type: TrackType.Main }; break; case 1: drumsSlot.value = { group, type: TrackType.Drums }; break; } break; }
            if (drums?.group === secondary?.group) { switch (Math.floor(Math.random() * 2)) { case 0: secondarySlot.value = { group, type: TrackType.Main }; break; case 1: drumsSlot.value = { group, type: TrackType.Drums }; break; } break; }
            break;

        case TrackGroup.KDA:
        case TrackGroup.Heartsteel:
        case TrackGroup.TrueDamage:
        case TrackGroup.Pentakill:
            if (!main && !drums && !secondary)
            {
                mainSlot.value = { group, type: TrackType.Main };
                drumsSlot.value = { group, type: TrackType.Drums };
                secondarySlot.value = { group, type: TrackType.Secondary };
                break;
            }
            if (!main && !drums)
            {
                switch (Math.floor(Math.random() * 2))
                {
                    case 0: mainSlot.value = { group, type: TrackType.Main }; break;
                    case 1: mainSlot.value = { group, type: TrackType.Secondary }; break;
                }
                drumsSlot.value = { group, type: TrackType.Drums };
                break;
            }
            if (!secondary && !drums)
            {
                switch (Math.floor(Math.random() * 2))
                {
                    case 0: secondarySlot.value = { group, type: TrackType.Secondary }; break;
                    case 1: secondarySlot.value = { group, type: TrackType.Main }; break;
                }
                drumsSlot.value = { group, type: TrackType.Drums };
                break;
            }
            if (!main && !secondary) { mainSlot.value = { group, type: TrackType.Main }; secondarySlot.value = { group, type: TrackType.Secondary }; break; }
            if (!main) { switch (Math.floor(Math.random() * 2)) { case 0: mainSlot.value = { group, type: TrackType.Main }; break; case 1: mainSlot.value = { group, type: TrackType.Secondary }; break; } break; }
            if (!drums) { drumsSlot.value = { group, type: TrackType.Drums }; break; }
            if (!secondary) { switch (Math.floor(Math.random() * 2)) { case 0: secondarySlot.value = { group, type: TrackType.Secondary }; break; case 1: secondarySlot.value = { group, type: TrackType.Main }; break; } break; }

            if (main?.group === drums?.group && drums?.group === secondary?.group)
            {
                const choice = Math.floor(Math.random() * 5);
                switch (choice)
                {
                    case 0: mainSlot.value = Math.random() < 0.5 ? { group, type: TrackType.Main } : { group, type: TrackType.Secondary }; drumsSlot.value = { group, type: TrackType.Drums }; break;
                    case 1: secondarySlot.value = Math.random() < 0.5 ? { group, type: TrackType.Secondary } : { group, type: TrackType.Main }; drumsSlot.value = { group, type: TrackType.Drums }; break;
                    case 2: mainSlot.value = Math.random() < 0.5 ? { group, type: TrackType.Main } : { group, type: TrackType.Secondary }; break;
                    case 3: drumsSlot.value = { group, type: TrackType.Drums }; break;
                    case 4: secondarySlot.value = Math.random() < 0.5 ? { group, type: TrackType.Secondary } : { group, type: TrackType.Main }; break;
                }
                break;
            }
            if (main?.group === drums?.group) { switch (Math.floor(Math.random() * 2)) { case 0: mainSlot.value = { group, type: TrackType.Main }; break; case 1: drumsSlot.value = { group, type: TrackType.Drums }; break; } break; }
            if (drums?.group === secondary?.group) { switch (Math.floor(Math.random() * 2)) { case 0: secondarySlot.value = { group, type: TrackType.Main }; break; case 1: drumsSlot.value = { group, type: TrackType.Drums }; break; } break; }
            break;
    }
}

function addNoOrigin(mainSlot, secondarySlot)
{
    const main = mainSlot.value;
    const secondary = secondarySlot.value;

    const invalidGroup = [TrackGroup.Jazz, TrackGroup.Maestro, TrackGroup.Hyperpop];

    if (main && !invalidGroup.includes(main.group)) return;
    if (secondary && !invalidGroup.includes(secondary.group)) return;

    if (!main)
    {
        mainSlot.value = { group: TrackGroup.NoOrigin, type: TrackType.Main };
    } else
    {
        secondarySlot.value = { group: TrackGroup.NoOrigin, type: TrackType.Main };
    }
}
