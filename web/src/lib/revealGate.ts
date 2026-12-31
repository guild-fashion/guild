import { REVEAL } from "@/data/drop";

export const REVEAL_SEEN = "guild_reveal_seen";

/**
 * Runs before the first paint, so the page never flashes before the film.
 * Only on launch day, only when the visit starts on the home page, once per
 * visit, and never for people who asked for less motion.
 */
export const REVEAL_GATE = `(function(){try{if(location.pathname!=="/")return;var f=/[?&]reveal=1/.test(location.search),n=Date.now();
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(!f&&(n<${Date.parse(REVEAL.from)}||n>=${Date.parse(REVEAL.until)}||sessionStorage.getItem("${REVEAL_SEEN}")))return;
document.documentElement.dataset.reveal=""}catch(e){}})()`;
