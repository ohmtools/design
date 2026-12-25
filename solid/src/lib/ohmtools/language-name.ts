/** What a language calls itself: "Deutsch", "English" */
export const languageName = (locale: string) =>
  new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;
