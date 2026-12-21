import { useFavourite, useFavouritePending } from '../../queries/use-favourite'

/**
 * The pin on a saved match: a star, filled when it is a favourite. 44px, so it is easy to hit beside a row. While a
 * change to this match is on its way every star for it waits (the full-time card and the history can both show it);
 * stars on other matches stay free.
 */
export function FavouriteStar({ id, favourite, label }: { id: string, favourite: boolean, label: string }) {
  const toggle = useFavourite(id)
  const pending = useFavouritePending(id)
  return (
    <button
      type="button"
      className={`flex size-11 shrink-0 items-center justify-center text-2xl ${favourite ? 'text-warning' : 'text-muted'}`}
      aria-pressed={favourite}
      aria-label={favourite ? `Unpin ${label} from favourites` : `Pin ${label} as a favourite`}
      disabled={pending}
      onClick={() => toggle.mutate(!favourite)}
    >
      <span aria-hidden="true">{favourite ? '★' : '☆'}</span>
    </button>
  )
}
