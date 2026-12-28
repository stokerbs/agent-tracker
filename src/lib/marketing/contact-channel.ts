/**
 * Infer the contact channel from a CTA href so every LINE / WhatsApp / phone /
 * email / Facebook / WeChat link on the marketing site reports the same
 * `contact_click` event without each call site repeating the mapping.
 * Pure — unit-tested in contact-channel.test.ts.
 */
export type ContactChannel = "line" | "whatsapp" | "phone" | "email" | "facebook" | "wechat";

export function channelForHref(href: string | undefined | null): ContactChannel | undefined {
  if (!href) return undefined;
  const h = href.trim().toLowerCase();
  if (/^tel:\+?[0-9(). -]*\d[0-9(). -]*$/.test(h)) return "phone";
  if (h.startsWith("mailto:")) return "email";
  if (h.startsWith("line:")) return "line";
  if (h.startsWith("whatsapp:")) return "whatsapp";
  if (h.startsWith("weixin:")) return "wechat";
  if (!/^(?:https?:)?\/\//.test(h)) return undefined;
  try {
    const u = new URL(h.startsWith("//") ? "https:" + h : h);
    if (u.username || u.password) return undefined;
    const host = (name: string) => u.hostname === name || u.hostname.endsWith("." + name);
    if (host("lin.ee") || host("line.me")) return "line";
    if (host("whatsapp.com") || host("wa.me")) return "whatsapp";
    if (host("facebook.com") || host("fb.com") || host("m.me")) return "facebook";
    if (host("weixin.qq.com") || host("wechat.com")) return "wechat";
  } catch { /* A malformed URL isn't a contact. */ }
  return undefined;
}
