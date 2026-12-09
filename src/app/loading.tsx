/** Streamed instantly while the editor's JavaScript loads. */
export default function Loading() {
  return (
    <div className="flex h-screen items-center justify-center gap-3 text-sm text-stone-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
      Opening your home…
    </div>
  );
}
