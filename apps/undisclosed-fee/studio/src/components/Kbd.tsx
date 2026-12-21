/** A key to press, shown beside the control it works. */
export function Kbd({ children }: { children: string }) {
  return <kbd className="kbd kbd-xs ml-1.5 border-current/30 bg-transparent text-current opacity-70">{children}</kbd>
}
