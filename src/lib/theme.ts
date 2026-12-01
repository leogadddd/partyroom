export const THEME_KEY = "partyroom:theme";

/**
 * Runs before first paint (inlined in <head>) so the page never flashes the
 * wrong theme. Light by default; dark only if the visitor picked it.
 */
export const THEME_SCRIPT = `(function(){var t="light";try{if(localStorage.getItem("${THEME_KEY}")==="dark")t="dark"}catch(e){}document.documentElement.dataset.theme=t})()`;
