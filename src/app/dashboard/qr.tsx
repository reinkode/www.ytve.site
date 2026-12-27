"use client";
import QRCode from "qrcode";
import { useState } from "react";

export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="cursor-pointer underline underline-offset-4 hover:text-brand"
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}>
      {copied ? done : label}
    </button>
  );
}

/** The QR code is made in the browser; nothing is sent anywhere. */
export function QrButton({ value, name, label, download }: { value: string; name: string; label: string; download: string }) {
  const [image, setImage] = useState("");
  return (
    <span className="inline-block">
      <button type="button" aria-expanded={Boolean(image)} className="cursor-pointer underline underline-offset-4 hover:text-brand"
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
