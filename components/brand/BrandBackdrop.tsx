import { SHIELD_OUTLINE, STAR } from "./paths";

/** Static, near-invisible brand geometry behind screens. */
export function BrandBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,var(--color-brand-50)_0%,transparent_60%)]" />
      <svg className="absolute inset-0 h-full w-full text-brand-700 opacity-[0.045]">
        <defs>
          <pattern id="edex-stars" width="96" height="96" patternUnits="userSpaceOnUse">
            <path d={STAR} fill="currentColor" transform="translate(32 33) scale(0.1) translate(-320 -268)" />
            <path d={STAR} fill="currentColor" transform="translate(80 81) scale(0.06) translate(-320 -268)" />
          </pattern>
          <radialGradient id="edex-fade" cx="50%" cy="45%" r="65%">
            <stop offset="35%" stopColor="#fff" stopOpacity="0" />
            <stop offset="100%" stopColor="#fff" stopOpacity="1" />
          </radialGradient>
          <mask id="edex-mask">
            <rect width="100%" height="100%" fill="url(#edex-fade)" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="url(#edex-stars)" mask="url(#edex-mask)" />
      </svg>
      <svg
        viewBox="140 120 360 426"
        className="absolute -right-[12vmin] -bottom-[18vmin] h-[78vmin] text-brand-600 opacity-[0.06]"
      >
        <path d={SHIELD_OUTLINE} fill="none" stroke="currentColor" strokeWidth={2} />
        <path d={SHIELD_OUTLINE} fill="none" stroke="currentColor" strokeWidth={1} transform="translate(320 330) scale(0.9) translate(-320 -330)" />
      </svg>
    </div>
  );
}
