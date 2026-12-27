import type { CocoaLeft } from '../../../play/cable-car'

/** What became of the cup of cocoa on the rail, on the line at the bottom as you get out. One of them, in no order. */
export const cocoaWords: Record<CocoaLeft, readonly string[]> = {
  full: [
    'The cocoa’s still full. It’s got its skin on',
    'Not a drop out of the cocoa',
    'The cocoa didn’t notice that it had been anywhere',
    'Full to the brim. The cocoa’s proud of you',
  ],
  half: [
    'There’s half a cup of cocoa, and a damp rail',
    'Half the cocoa. The other half’s on your shoe',
    'The cocoa’s half full, if you’re that sort of person',
    'Half a cocoa. Somebody will want to know which half',
  ],
  drops: [
    'The cocoa’s mostly on the outside of the cup',
    'There’s a cup here, with a memory of cocoa in it',
    'The mountain’s had most of the cocoa',
    'No cocoa to speak of. The marshmallow held on',
  ],
}
