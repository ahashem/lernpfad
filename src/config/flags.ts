const isOn = (value: string | undefined): boolean => value === 'true' || value === 'on';
/** Off unless the build sets it. vite.config.ts writes the value into the app. */
export const packsOn = (): boolean => isOn(process.env.LERNPFAD_PACKS);
/** Sharing a goal as a link. */
export const shareOn = (): boolean => isOn(process.env.LERNPFAD_SHARE);
/** The Muslim daily routine pack. */
export const muslimPackOn = (): boolean => isOn(process.env.LERNPFAD_MUSLIM_PACK);
/** The settings have a page "Pakete" as soon as there is something to put on it. */
export const packsPageOn = (): boolean => packsOn() || shareOn() || muslimPackOn();
