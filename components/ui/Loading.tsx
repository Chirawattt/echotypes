/** The little train rides while something is on its way. */
export default function Loading({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div role="status" className={`flex flex-col items-center gap-2 text-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/echotype-logo-32.png" alt="" width={32} height={32} className="loading-train [image-rendering:pixelated]" />
      <span>{label}</span>
    </div>
  );
}

export function LoadingScreen({ label = 'กำลังโหลด' }: { label?: string }) {
  return (
    <main id="page-main" className="min-h-dvh px-4 pt-[30vh]">
      <Loading label={label} className="halo text-xl" />
    </main>
  );
}
