/** Off unless the build sets it. vite.config.ts writes the value into the app. */
export const packsOn = (): boolean => process.env.LERNPFAD_PACKS === 'on';
/** Sharing a goal as a link. */
export const shareOn = (): boolean => process.env.LERNPFAD_SHARE === 'on';
/** The settings have a page "Pakete" as soon as there is something to put on it. */
export const packsPageOn = (): boolean => packsOn() || shareOn();
