export const THEME_KEY = "partyroom:theme";

/**
 * Runs before first paint (inlined in <head>) so the page never flashes the
 * wrong theme. Uses the saved choice, else follows the system setting live.
 */
export const THEME_SCRIPT = `(function(){try{var m=window.matchMedia("(prefers-color-scheme: dark)");var a=function(){var t=localStorage.getItem("${THEME_KEY}");document.documentElement.dataset.theme=t||(m.matches?"dark":"light")};a();m.addEventListener("change",a)}catch(e){document.documentElement.dataset.theme="light"}})()`;
