import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-lg font-semibold text-stone-800">This page isn&apos;t here</h1>
      <Link href="/" className="text-sm text-orange-600 hover:underline">
        Back to your home
      </Link>
    </main>
  );
}
