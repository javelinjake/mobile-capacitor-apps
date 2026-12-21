/** A toggle chip's look: chosen, or not. */
export const chip = (on: boolean) => `min-h-11 shrink-0 px-3 text-sm font-semibold ${on ? 'bg-raised text-primary shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`
