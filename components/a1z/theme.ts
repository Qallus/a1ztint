export const THEME_STORAGE_KEY = "a1z:theme";
export type Theme = "dark" | "light";

/** One theme for every public page: <html data-frontend-theme>. Dark unless the visitor saved light. Runs before paint. */
export const themeInitScript = `try{if(localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})==="light")document.documentElement.setAttribute("data-frontend-theme","light")}catch(e){}`;
