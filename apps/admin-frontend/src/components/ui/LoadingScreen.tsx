export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-app">
      <div className="flex flex-col items-center gap-5">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-lg font-bold text-white shadow-lg shadow-brand-600/20">
          S
          <span className="absolute -inset-2 animate-ping rounded-2xl border border-brand-300 opacity-30" />
        </div>

        <div className="space-y-1 text-center">
          <p className="text-sm font-semibold text-ink">
            Loading workspace
          </p>
          <p className="text-xs text-subtle">
            Restoring your admin session…
          </p>
        </div>
      </div>
    </div>
  );
}
