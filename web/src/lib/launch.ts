/**
 * When the new site opens to the public (India time). Until then the live
 * address shows Coming Soon; the switch is a clock check in src/proxy.ts, so
 * nothing has to run at that moment. Preview links always show the new site.
 */
export const LAUNCH_AT = "2027-01-01T00:00:00+05:30";

/** false: the public address stays on Coming Soon whatever the clock says. */
export const ARMED: boolean = false;

/**
 * SHA-256 of the key that opens the real address early, with /?early=KEY. Razorpay only takes
 * payments on guildstore.online, so that is where a booking has to be tried. The key is not
 * kept here: this repository is public.
 */
export const EARLY_KEY_HASH = "f79bd13c99e8fff5e2f7a8f77a59cca4e83987373c29a549bf6c7f3ae88d696e";
