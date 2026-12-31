import { SINFUL_WHITE } from "@/data/drop";
import { site } from "./site";

export const orderChannel: "whatsapp" | "instagram" = SINFUL_WHITE.orderWhatsapp ? "whatsapp" : "instagram";
export const orderChannelLabel = orderChannel === "whatsapp" ? "WhatsApp" : "Instagram";

const handle = site.instagram.replace(/\/$/, "").split("/").pop();

/**
 * Where an order goes. WhatsApp opens with the message written; Instagram has
 * no way to pre-fill a DM, so callers copy `text` to the clipboard first.
 */
export function orderUrl(text: string) {
  return orderChannel === "whatsapp"
    ? `https://wa.me/${SINFUL_WHITE.orderWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
    : `https://ig.me/m/${handle}`;
}

export function orderText(lines: { name: string; size: string; qty: number }[], total: string) {
  return [
    "Hi Guild, I want to order:",
    ...lines.map((l) => `• ${l.name}, size ${l.size} × ${l.qty}`),
    `Total ${total}`,
    "My name and delivery address (or pickup at the store):",
  ].join("\n");
}
