/** Browsers built into other apps. They break payments, sign-ins and the 3D shirt more often than real ones. */
export const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|Messenger|WhatsApp|Snapchat|musical_ly|BytedanceWebview|TikTok|Pinterest\/|LinkedInApp|Twitter| Line\/|; wv\)/i;

export const IN_APP_STAY = "guild_in_app_stay";

/** Coming back from paying has to finish where it started. */
const LEAVE_ALONE = /^\/booking(\/|$)/;

/** Runs before the first paint, and before the film's own check, so the film is not spent in the wrong browser. */
export const IN_APP_GATE = `(function(){try{if(!${IN_APP}.test(navigator.userAgent)||${LEAVE_ALONE}.test(location.pathname))return;
try{if(sessionStorage.getItem("${IN_APP_STAY}"))return}catch(e){}
document.documentElement.dataset.inApp=""}catch(e){}})()`;

/**
 * The same page in the phone's own browser. Android opens the default one; iPhones only offer Safari.
 * Neither is promised by the app it is opened from, so the page always shows the by-hand way too.
 */
export function outsideUrl(href: string, userAgent: string): string {
  const url = new URL(href);
  // The real browser cannot tell where the visitor came from, so the address says it.
  const app = /Instagram|WhatsApp|Snapchat|TikTok|Pinterest|LinkedIn|Twitter|FB/i.exec(userAgent)?.[0].toLowerCase();
  if (app && !url.searchParams.has("utm_source")) url.searchParams.set("utm_source", app);
  const rest = `${url.host}${url.pathname}${url.search}`;
  return /Android/i.test(userAgent)
    ? `intent://${rest}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`
    : `x-safari-https://${rest}`;
}
