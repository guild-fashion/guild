/** Close-ups made from the full-size shirt photo, 1600 x 1280. */
export const CLOSE_UPS = [
  { file: "spider", title: "The spider hangs on the left.", text: "On its own thread, over the heart.", alt: "Close-up of the black spider on its thread, on the left chest" },
  { file: "collar", title: "Open at the neck.", text: "A full button front, with the black Guild label inside the collar.", alt: "Close-up of the open collar and the black Guild label" },
  { file: "cuff", title: "Short body, long sleeves.", text: "Boxy and cropped, with dropped shoulders and buttoned cuffs. No pocket.", alt: "Close-up of the cuff hanging below the cropped hem" },
] as const;

export function CloseUp({ file, alt, sizes }: { file: string; alt: string; sizes: string }) {
  const src = `/images/sinful-white/close-${file}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${src}.webp`} srcSet={`${src}-800.webp 800w, ${src}.webp 1600w`} sizes={sizes} alt={alt} width={1600} height={1280} loading="lazy" />
  );
}
