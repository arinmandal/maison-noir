import Link from "next/link";

export default function NotFound() {
  return (
    <main className="section container-page flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <p className="eyebrow text-muted">Page not found</p>
      <h1 className="text-display">This piece is no longer here</h1>
      <p className="max-w-md text-body text-muted">
        The page you are looking for may have moved, or the piece may have left the
        collection.
      </p>
      <Link href="/" className="btn btn-primary mt-3">
        Return to the Maison
      </Link>
    </main>
  );
}
