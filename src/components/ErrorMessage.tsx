export function ErrorMessage({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"
    >
      <p className="font-semibold">Failed to load artworks</p>
      <p className="mt-1 text-sm">{message}</p>
    </div>
  )
}
