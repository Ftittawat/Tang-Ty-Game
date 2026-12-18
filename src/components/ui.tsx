/** Page frame shared by the header and every page's content, so widths never jump between pages. */
export const pageCls = "mx-auto w-full max-w-[1400px] px-4 sm:px-6";

/** From lg up, makes a dialog as wide as the content inside pageCls (frame minus its gutters). */
export const pageWideDialogCls = "lg:w-[calc(100%-3rem)] lg:max-w-[calc(1400px-3rem)]";

/** White rounded surface used for cards and page sections. */
export const surfaceCls = "rounded-3xl bg-white shadow-card ring-1 ring-black/[0.04]";

/** 16px on touch screens: iOS zooms the page in when a smaller field gets focus. */
export const fieldCls =
  "min-w-0 rounded-xl border border-black/[0.08] bg-white px-3 py-2 text-sm pointer-coarse:text-base outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/15 disabled:bg-slate-50";

export const inputCls = `${fieldCls} w-full`;

export const labelCls = "mb-1.5 block text-xs font-medium text-slate-600";

export const primaryBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgb(0_122_255/0.25),0_4px_12px_-4px_rgb(0_122_255/0.45)] transition hover:bg-sky-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

export const ghostBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-black/[0.08] transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60";

export const dangerBtn =
  "inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-[#ff3b30] transition hover:bg-[#ff3b30]/10 disabled:opacity-60";

/** Round white icon button (column "+", settings gear). */
export const iconBtn =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow-card ring-1 ring-black/[0.04] transition hover:text-slate-900 hover:shadow-lift active:scale-95";

/** Round gray "✕" in a sheet's header. */
export const closeBtn =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-slate-500 transition hover:bg-black/[0.08] hover:text-slate-800";

/** Small tinted pill, e.g. "ทะเล" on a card. */
export const pillCls = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium";

export function Logo({ className = "size-9" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt="" width={256} height={256} className={`rounded-[23%] ${className}`} />;
}
