import Link from "next/link";

type Props = { code: string; title: string; text: string; homeLabel: string; children?: React.ReactNode; note?: React.ReactNode };

export default function ErrorScreen({ code, title, text, homeLabel, children, note }: Props) {
  return (
    <main className="container-page flex min-h-screen flex-col items-center justify-center py-16 text-center">
      <p className="stripe font-display text-7xl font-extrabold leading-none sm:text-9xl">{code}</p>
      <h1 className="heading mt-8">{title}</h1>
      <p className="mt-4 max-w-md text-xl">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-brand">{homeLabel}</Link>
        {children}
      </div>
      {note}
    </main>
  );
}
