"use client";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/content/en";

export default function HomeRedirect({ t, seconds = 8 }: { t: Dictionary["errors"]; seconds?: number }) {
  const [left, setLeft] = useState(seconds);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!active) return;
    if (left <= 0) {
      window.location.replace("/");
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, active]);

  if (!active) return <p className="mt-6 text-muted">{t.cancelled}</p>;

  return (
    <p className="mt-6 text-muted">
      {t.redirecting.replace("{seconds}", String(left))}{" "}
      <button type="button" onClick={() => setActive(false)} className="cursor-pointer underline underline-offset-4 hover:text-brand">
        {t.stay}
      </button>
    </p>
  );
}
