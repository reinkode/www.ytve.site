"use client";
import QRCode from "qrcode";
import { useState } from "react";

export function CopyButton({ value, label, done }: { value: string; label: React.ReactNode; done: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="group/act inline-flex cursor-pointer items-center gap-1 rounded-md border border-navy/15 px-2 py-1 transition hover:border-brand hover:text-brand"
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}>
      {copied ? done : label}
    </button>
  );
}

/** The QR code is made in the browser; nothing is sent anywhere. */
export function QrButton({ value, name, label, download }: { value: string; name: string; label: React.ReactNode; download: string }) {
  const [image, setImage] = useState("");
  return (
    <span className="inline-block">
      <button type="button" aria-expanded={Boolean(image)} className="group/act inline-flex cursor-pointer items-center gap-1 rounded-md border border-navy/15 px-2 py-1 transition hover:border-brand hover:text-brand"
        onClick={async () => setImage(image ? "" : await QRCode.toDataURL(value, { width: 600, margin: 2 }))}>
        {label}
      </button>
      {image && (
        <span className="mt-2 block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={`QR ${value}`} width={160} height={160} />
          <a href={image} download={`qr-${name}.png`} className="underline underline-offset-4">{download}</a>
        </span>
      )}
    </span>
  );
}
