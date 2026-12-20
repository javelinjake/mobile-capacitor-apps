import type { ComboboxOption } from '@ld/forms'
import { Combobox, EmailInput, FilterField, foldText, FormActions, LdForm, PasswordInput, SubmitButton, TextareaInput, TextInput, useFormDirty } from '@ld/forms'
import { useToast } from '@ld/ui'
import { useMemo, useState } from 'react'
import * as v from 'valibot'
import { PackageSection, Sample } from '@/components/Showcase'
import { PLAYERS } from '@/sample-data'

const MIN_CHARS = 3

/** The caller filters and ranks: names starting with the query first, then any word starting with it, at most 4. */
function suggest(query: string): ComboboxOption[] {
  const folded = foldText(query.trim())
  if (folded.length < MIN_CHARS)
    return []
  const starts = PLAYERS.filter(player => foldText(player.label).startsWith(folded))
  const words = PLAYERS.filter(player => !starts.includes(player) && foldText(player.label).split(/\s+/).some(word => word.startsWith(folded)))
  return [...starts, ...words].slice(0, 4)
}

const schema = v.object({
  name: v.pipe(v.string(), v.minLength(1, 'Enter a name')),
  email: v.pipe(v.string(), v.email('Enter an email address')),
  password: v.pipe(v.string(), v.minLength(8, 'At least 8 characters')),
  bio: v.string(),
})

type Values = v.InferOutput<typeof schema>

export function FormsSection() {
  const toast = useToast()
  const [query, setQuery] = useState('Kev')
  const [picked, setPicked] = useState<string | null>(null)
  const [queryAbove, setQueryAbove] = useState('')
  const [filter, setFilter] = useState('')
  const filtered = PLAYERS.map(player => player.label).filter(label => foldText(label).includes(foldText(filter.trim())))
  const options = useMemo(() => suggest(query), [query])
  const dirty = useFormDirty()

  return (
    <PackageSection id="forms" title="@ld/forms">
      <Sample name="Combobox" note="Type 3+ letters (try “kev”, “ozil”, “pires”). Up/Down, Enter, Escape. Accents and case are ignored.">
        <Combobox
          id="answer"
          label="Your answer"
          query={query}
          onQueryChange={(next) => {
            setQuery(next)
            setPicked(null)
          }}
          options={options}
          onSelect={(option) => {
            setQuery(option.label)
            setPicked(option.label)
          }}
          minChars={MIN_CHARS}
          emptyText="No player by that name"
          inputClassName="ld-display h-14 text-3xl"
        />
        <p className="text-sm text-base-content/70">{picked ? `Picked: ${picked}` : 'Suggestions come from every player on file, right or wrong.'}</p>
      </Sample>

      <Sample name="Combobox placement=&quot;above&quot;" note="For an answer box docked above a phone's keyboard: suggestions open upwards over the content, best match nearest the field.">
        <div className="flex h-72 flex-col justify-end bg-base-200 p-3">
          <p className="mb-auto text-sm text-base-content/70">The content above, which the list covers while it is open.</p>
          <Combobox id="answer-above" label="Your answer" query={queryAbove} onQueryChange={setQueryAbove} options={suggest(queryAbove)} onSelect={option => setQueryAbove(option.label)} minChars={MIN_CHARS} placement="above" inputClassName="ld-display h-14 text-3xl" />
        </div>
      </Sample>

      <Sample name="FilterField" note="When the page is the list: the docked field filters the rows in place, with no popup to cover them. Enter picks the first match, Escape clears, the count is announced.">
        <div className="flex h-72 flex-col bg-base-200">
          <p className="px-3 pt-2 text-sm text-base-content/70" aria-hidden="true">{`${filtered.length} found`}</p>
          <ul className="min-h-0 flex-1 overflow-y-auto px-3">
            {filtered.slice(0, 30).map(player => <li key={player} className="border-b border-base-300 py-2">{player}</li>)}
          </ul>
          <FilterField id="filter-players" label="Search players" query={filter} onQueryChange={setFilter} onSubmit={() => setFilter(filtered[0] ?? filter)} status={`${filtered.length} found`} className="border-t border-base-300 bg-base-100 p-3" />
        </div>
      </Sample>

      <Sample name="LdForm and fields" note={`Valibot schema, React Hook Form. Press Save empty: each invalid field gets aria-invalid and names its error in aria-describedby. Dirty: ${dirty ? 'yes' : 'no'}.`}>
        <LdForm<Values>
          schema={schema}
          defaultValues={{ name: '', email: '', password: '', bio: '' }}
          onSubmit={values => toast.push(`Saved ${values.name}`, 'success')}
        >
          {form => (
            <>
              <TextInput<Values> name="name" label="Name" control={form.control} />
              <EmailInput<Values> name="email" label="Email" control={form.control} />
              <PasswordInput<Values> name="password" label="Password" control={form.control} autoComplete="new-password" />
              <TextareaInput<Values> name="bio" label="Bio" control={form.control} />
              <FormActions>
                <SubmitButton label="Save" pending={form.formState.isSubmitting} />
              </FormActions>
            </>
          )}
        </LdForm>
      </Sample>
    </PackageSection>
  )
}
