import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell inner-page not-found">
      <h1 className="display">Página no encontrada</h1>
      <Link className="button button--red" href="/catalogo">Volver al catálogo</Link>
    </div>
  );
}
