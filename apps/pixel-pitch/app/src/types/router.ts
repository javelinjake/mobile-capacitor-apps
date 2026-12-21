/** What a route says about itself in its `handle`, read with `useRouteHandle`. */
export interface RouteHandle {
  /** The header's title. */
  title?: string
  /** Where the back button goes, when it is not just the last screen (an arcade game goes back to the arcade). */
  backTo?: string
}
