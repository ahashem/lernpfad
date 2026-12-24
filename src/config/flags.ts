const isOn = (value: string | undefined): boolean => value === 'true' || value === 'on';
const isOff = (value: string | undefined): boolean => value === 'false' || value === 'off';

// vite.config.ts writes these values into the app.
/** Suggested topics and daily routines. On unless the build switches them off. */
export const packsOn = (): boolean => !isOff(process.env.LERNPFAD_PACKS);
/** Sharing a goal as a link. Off unless the build sets it. */
export const shareOn = (): boolean => isOn(process.env.LERNPFAD_SHARE);
/** The Muslim daily routine pack. On unless the build switches it off. */
export const muslimPackOn = (): boolean => !isOff(process.env.LERNPFAD_MUSLIM_PACK);
/** The settings have a page "Pakete" as soon as there is something to put on it. */
export const packsPageOn = (): boolean => packsOn() || shareOn() || muslimPackOn();
