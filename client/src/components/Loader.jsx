export default function Loader({ label = 'Curating your journey...' }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-gold-500/25 border-t-gold-500" />
        <span className="h-2.5 w-2.5 rounded-full bg-ocean-800" />
      </div>
      <p className="font-editorial text-xl italic text-ocean-900">{label}</p>
    </div>
  );
}
