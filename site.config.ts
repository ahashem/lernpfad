/**
 * The person who runs this site, shown in the imprint and on the privacy page.
 * The build warns while a value is empty. The texts themselves are in src/i18n/de/legal.ts.
 *
 * This repository is public. Name, address and email come from build variables, see the README.
 */
export const siteConfig = {
  owner: process.env.LERNPFAD_OWNER ?? '',
  email: process.env.LERNPFAD_EMAIL ?? '',
};
