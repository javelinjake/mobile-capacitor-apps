import { useGoBack } from '@ld/app-kit/router'
import { nameProblem, sayNameProblem, tidyName } from '@ld/mother-dough-core'
import { useState } from 'react'
import { Jar } from '@/components/art/Jar'
import { NameField } from '@/components/NameField'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { sayRefusal } from '@/lib/family/refusals'
import { useFamily, useRename } from '@/lib/family/use-family'
import { SETTINGS } from '@/lib/places'
import { useHim } from '@/lib/save/game'

/** A new name on the label. It is checked again by the server, and everybody in the family sees it. */
export function NameScreen() {
  const { starter, look } = useHim()
  const goBack = useGoBack(SETTINGS)
  const rename = useRename()
  const { family } = useFamily()
  const [name, setName] = useState(starter.name)
  const [hasTried, setTried] = useState(false)
  const problem = nameProblem(name)
  const wrong = hasTried && problem ? sayNameProblem(problem) : rename.error ? sayRefusal(rename.error) : null

  function change() {
    setTried(true)
    if (problem)
      return
    if (tidyName(name) === starter.name && !family?.isNameHidden)
      goBack()
    else
      rename.mutate(name, { onSuccess: goBack })
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="Change his name" onBack={goBack} />
      <form
        className="flex min-h-0 flex-1 flex-col"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          change()
        }}
      >
        <ScreenBody className="justify-center">
          <Jar look={look} level={0.8} mood="rising" name={tidyName(name) || '?'} className="mx-auto mb-6 min-h-0 max-h-60 flex-1" />
          <NameField
            name={name}
            wrong={wrong}
            hint={family?.isNameHidden ? 'Three people reported the last one, so nobody can see it. Pick another and he’s back.' : 'Your friends will see this, and so will anyone further down the family.'}
            onChange={(typed) => {
              rename.reset()
              setName(typed)
            }}
            onTooLong={() => setTried(true)}
          />
        </ScreenBody>
        <ScreenActions><button type="submit" className="btn btn-primary btn-main" disabled={rename.isPending}>{rename.isPending ? 'Writing the label' : 'Change it'}</button></ScreenActions>
      </form>
    </Screen>
  )
}
