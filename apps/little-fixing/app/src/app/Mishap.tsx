import type { ReactNode } from 'react'
import { Component } from 'react'

/** If a page breaks, this and not an empty screen. The village was saved as you played, so opening it again loses next to nothing. */
export class Mishap extends Component<{ children: ReactNode }, { isBroken: boolean }> {
  override state = { isBroken: false }

  static getDerivedStateFromError() {
    return { isBroken: true }
  }

  override render() {
    if (!this.state.isBroken)
      return this.props.children
    return (
      <main className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-neutral p-6 text-center text-neutral-content" role="alert">
        <h1 className="text-3xl leading-none">Something’s come loose</h1>
        <p className="text-lg">It’s us, not you. Your village is still here.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Carry on</button>
      </main>
    )
  }
}
