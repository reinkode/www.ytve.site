import type { Dictionary } from "@/content/en";
import { site, videoIds } from "@/content/site";

/** Contact buttons. With no details in content/site.ts, invites visitors to ask on YouTube. */
export default function Contact({ t }: { t: Dictionary["contact"] }) {
  const { whatsapp, email, booking } = site.contact;
  const options = [
    booking && { href: booking, label: t.booking },
    whatsapp && { href: `https://wa.me/${whatsapp}`, label: t.whatsapp },
    email && { href: `mailto:${email}`, label: t.email },
  ].filter(Boolean) as { href: string; label: string }[];

  if (options.length === 0) {
    options.push({ href: `https://www.youtube.com/watch?v=${videoIds[0]}`, label: t.comments });
  }

  return (
    <div className="flex flex-wrap gap-3">
      {options.map((o) => (
        <a key={o.href} href={o.href} target="_blank" rel="noopener noreferrer" className="btn btn-outline">{o.label}</a>
      ))}
    </div>
  );
}
