import { site } from "@/lib/site";
import { returnUrl, type Checkout } from "./api";

type Razorpay = new (options: object) => { open: () => void };
let loading: Promise<Razorpay> | null = null;

/** Razorpay only works when its script comes from Razorpay itself. */
export function loadRazorpay(): Promise<Razorpay> {
  loading ??= new Promise<Razorpay>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve((window as unknown as { Razorpay: Razorpay }).Razorpay);
    script.onerror = () => {
      script.remove();
      loading = null; // let the next tap try again
      reject(new Error("Razorpay did not load"));
    };
    document.head.append(script);
  });
  return loading;
}

/** Browsers inside other apps cannot run the popup, so Razorpay takes the whole page there. */
const insideAnotherApp = () => /Instagram|FBAN|FBAV|WhatsApp|; wv\)/i.test(navigator.userAgent);

/** "finished" means the customer completed it. Only the server can say it is paid. */
export async function pay(token: string, checkout: Checkout): Promise<"finished" | "closed"> {
  const Razorpay = await loadRazorpay();
  return new Promise((done) => {
    new Razorpay({
      ...checkout,
      name: site.shortName,
      image: `${site.url}/images/brand/icon-192.png`,
      theme: { color: "#0a0b0c", backdrop_color: "rgba(4,4,5,0.88)" },
      ...(insideAnotherApp()
        ? { redirect: true, callback_url: returnUrl(token) }
        : { handler: () => done("finished") }),
      modal: { ondismiss: () => done("closed"), confirm_close: true },
    }).open();
  });
}
