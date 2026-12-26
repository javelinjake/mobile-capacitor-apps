/** The test page has no pointer events of its own: a mouse event that also says which finger it is. */
export class FingerEvent extends MouseEvent {
  readonly pointerId: number
  readonly pointerType: string
  constructor(type: string, options: PointerEventInit = {}) {
    super(type, options)
    this.pointerId = options.pointerId ?? 0
    this.pointerType = options.pointerType ?? 'touch'
  }
}
