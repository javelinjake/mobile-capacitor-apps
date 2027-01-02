# First playable: the whole hole

Status: building
Size: large
Summary: A new idle digging game, playable from the first cocktail stick to the other side of the Earth and then the Moon, to judge the look, the feel and the pace on a phone.

Branch: `claude/beautiful-volta-p002eb`.

## Why

The owner asked on 2 January 2027 for "a different version of the dig game, maybe more incremental idle but still good
graphics, digging by itself if needed, or tapping to dig faster", new and refreshed.

What the playtests of Deeper Than Dave said, and what this does about each:

| Said there | Here |
| --- | --- |
| The look and Dave are loved | The same people, tools and finds, carried over and built on |
| Digging in odd places, and behind him | Everybody works on one floor in front of you, cut away at the front, and the whole floor goes down together |
| Hard to see what has been dug | The front of the hole is cut open: the ground below, and what is buried in it, is on show |
| Work came in lumps | Every layer comes off in 24 pieces, one after another, and the digging never stops |
| Tools and arms going behind the man | The view never turns, and every dig is made towards it |

## Decisions

| Question | Decision |
| --- | --- |
| Engine | The repo's own: React, Capacitor and three.js, as Skirting Board GP. It runs in a browser as well as in an app, so it can be played from a link |
| Name | Down Tools. Slug `down-tools`, ID `uk.co.lewisdigital.downtools` |
| What tapping is for | It digs where you touch, and fills a bar that makes everybody faster, up to three times. Never needed, always worth it |
| How money is made | One way: muck goes up in the bucket and sells. Everything else makes that bigger |
| What starting again keeps | The shelf of finds and the know-how. It is offered from about 60 metres down, and never forced |
| Length | About eleven days for a keen player to come out of the other side, then the Moon |
| Money, adverts, accounts | None |

## Done when

- [x] The hole can be dug from the top to the other side, filled in and dug again, and the Moon after it
- [x] Time away is paid once, up to eight hours, with a report
- [x] Ten things to hire, all of them on show in the hole, and 24 pieces of kit
- [x] 60 finds on nine shelves, and 12 places to break into
- [x] Plays at 320 pixels wide, with reduced motion, and where the phone cannot draw 3D
- [ ] Played on the owner's phone: frame rate, heat, sound, and whether the first ten minutes hold

## Not in this

Store release, a live web address, notifications, music, and adverts or purchases.
