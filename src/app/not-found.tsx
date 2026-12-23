import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <Link href="/" className="btn btn-primary mt-6">
        Go home
      </Link>
    </div>
  );
}
