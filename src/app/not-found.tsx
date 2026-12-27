import Link from "next/link";
export default function NoEncontrada() {
  return (
    <main className="caja py-32">
      <h1 className="titulo">Esta página no existe</h1>
      <p className="mt-4">Revisa la dirección o vuelve al inicio.</p>
      <Link href="/" className="boton boton-rojo mt-8">Ir al inicio</Link>
    </main>
  );
}
