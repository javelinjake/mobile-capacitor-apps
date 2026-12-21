import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { gameConfig } from '../../config/client'
import { gameKeys } from '../../hooks/use-game'
import { gameApi } from '../../lib/game/game-api'
import { formatError } from '../../utils/format-error'

/** Pick or change the display name mates see. Checked by the server's word filter. */
export function NameForm({ initial, submitLabel = 'Save name', onSaved }: { initial?: string | null, submitLabel?: string, onSaved?: (name: string) => void }) {
  const client = useQueryClient()
  const [name, setName] = useState(initial ?? '')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const max = gameConfig().league.displayNameMaxLength

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        setPending(true)
        setError(null)
        gameApi.updateProfile(name)
          .then(async (profile) => {
            client.setQueryData(gameKeys.profile(), profile)
            await client.invalidateQueries({ queryKey: gameKeys.all })
            onSaved?.(profile.name ?? name)
          })
          .catch(reason => setError(formatError(reason)))
          .finally(() => setPending(false))
      }}
    >
      <label htmlFor="display-name" className="ld-label text-sm text-base-content/70">Display name</label>
      <input
        id="display-name"
        className="input ld-display h-14 w-full border-0 border-b-4 border-primary bg-neutral text-2xl text-neutral-content"
        value={name}
        maxLength={max}
        autoComplete="nickname"
        onChange={event => setName(event.target.value)}
      />
      {error
        ? <p role="alert" className="text-sm text-error">{error}</p>
        : (
            <p className="text-sm text-base-content/70">
              {`What your mates see. Up to ${max} characters.`}
            </p>
          )}
      <button type="submit" className="btn btn-primary ld-display min-h-14 text-2xl" disabled={pending || name.trim().length < 2}>{submitLabel}</button>
    </form>
  )
}
