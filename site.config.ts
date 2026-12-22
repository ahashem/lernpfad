/**
 * Details of the person or organisation that runs this site.
 * Each string is one paragraph, shown as plain text. The build warns while a page is empty.
 * What has to be here is for the owner to decide.
 *
 * This repository is public. Name, address and email come from build variables, see the README.
 */
export const siteConfig: { imprint: string[]; privacy: string[] } = {
  imprint: [process.env.LERNPFAD_OWNER ?? '', process.env.LERNPFAD_EMAIL ?? ''],
  privacy: [],
};
