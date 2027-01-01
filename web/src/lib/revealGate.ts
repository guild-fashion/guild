export const REVEAL_SEEN = "guild_reveal_seen";

/**
 * Runs before the first paint, so the page never flashes before the film.
 * The plain address plays it: the first time a phone or computer opens the home
 * page, then not again. Never for people who asked for less motion, and never
 * behind the "open in my browser" cover (lib/inApp.ts). /?reveal=1 replays it.
 */
export const REVEAL_GATE = `(function(){try{var d=document.documentElement;if(location.pathname!=="/"||d.dataset.inApp!==undefined)return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
if(!/[?&]reveal=1/.test(location.search)&&localStorage.getItem("${REVEAL_SEEN}"))return;
d.dataset.reveal=""}catch(e){}})()`;
