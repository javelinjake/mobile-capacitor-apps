import type { ReactNode } from 'react'
import type { Control, DefaultValues, FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'
import type { GenericSchema } from 'valibot'
import { valibotResolver } from '@hookform/resolvers/valibot'
import { useEffect, useId, useSyncExternalStore } from 'react'
import { Controller, useForm } from 'react-hook-form'

const dirtyForms = new Set<string>()
const dirtyListeners = new Set<() => void>()
let dirtySnapshot = false

function publishDirty(id: string, dirty: boolean) {
  if (dirty)
    dirtyForms.add(id)
  else
    dirtyForms.delete(id)

  dirtySnapshot = dirtyForms.size > 0
  dirtyListeners.forEach(listener => listener())
}

function hasDirtyForm() {
  return dirtySnapshot
}

function subscribeFormDirty(listener: () => void) {
  dirtyListeners.add(listener)
  return () => dirtyListeners.delete(listener)
}

export function useFormDirty() {
  return useSyncExternalStore(subscribeFormDirty, hasDirtyForm, () => false)
}

export function LdForm<T extends FieldValues>({
  schema,
  defaultValues,
  onSubmit,
  children,
}: {
  schema: GenericSchema
  defaultValues: DefaultValues<T>
  onSubmit: (values: T) => Promise<void> | void
  children: (form: UseFormReturn<T>) => ReactNode
}) {
  const form = useForm<T>({
    defaultValues,
    resolver: valibotResolver(schema as never),
  })
  const id = useId()
  const dirty = form.formState.isDirty

  useEffect(() => {
    publishDirty(id, dirty)
    return () => publishDirty(id, false)
  }, [dirty, id])

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={form.handleSubmit(async (values) => {
        await onSubmit(values)
        form.reset(values)
      })}
    >
      {children(form)}
    </form>
  )
}

/**
 * The label, the control and its error. The error has an id the control names in `aria-describedby`, so a screen
 * reader reads it with the field, not only when the player happens to reach it. It sits outside the `label`, or it
 * would be read twice: once as part of the field's name and again as its description.
 */
function FieldShell({ label, error, errorId, children }: { label: string, error?: string, errorId: string, children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{label}</span>
        {children}
      </label>
      {error ? <span id={errorId} className="text-sm text-error">{error}</span> : null}
    </div>
  )
}

/** What a control needs to say it is invalid and which text says why. */
function errorProps(invalid: boolean, error: string | undefined, errorId: string) {
  return invalid ? { 'aria-invalid': true, 'aria-describedby': error ? errorId : undefined } : {}
}

interface InputProps<T extends FieldValues> {
  name: FieldPath<T>
  label: string
  control: Control<T>
  /** Hint for browsers and password managers, e.g. `new-password` on sign-up and reset screens. */
  autoComplete?: string
}

function TextControl<T extends FieldValues>({
  name,
  label,
  control,
  type,
  autoComplete,
}: InputProps<T> & { type: 'text' | 'email' | 'password' | 'textarea' }) {
  const errorId = useId()
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FieldShell label={label} error={fieldState.error?.message} errorId={errorId}>
          {type === 'textarea'
            ? <textarea {...field} {...errorProps(fieldState.invalid, fieldState.error?.message, errorId)} className="textarea textarea-bordered min-h-28 w-full" />
            : (
                <input
                  {...field}
                  {...errorProps(fieldState.invalid, fieldState.error?.message, errorId)}
                  type={type}
                  className="input input-bordered w-full"
                  autoComplete={autoComplete ?? (type === 'password' ? 'current-password' : type === 'email' ? 'username' : 'off')}
                />
              )}
        </FieldShell>
      )}
    />
  )
}

export function TextInput<T extends FieldValues>(props: InputProps<T>) {
  return <TextControl {...props} type="text" />
}

export function TextareaInput<T extends FieldValues>(props: InputProps<T>) {
  return <TextControl {...props} type="textarea" />
}

export function EmailInput<T extends FieldValues>(props: InputProps<T>) {
  return <TextControl {...props} type="email" />
}

export function PasswordInput<T extends FieldValues>(props: InputProps<T>) {
  return <TextControl {...props} type="password" />
}

export function SubmitButton({ label, pending = false, pendingLabel = 'Please wait…' }: {
  label: string
  pending?: boolean
  /** Shown while the form is sending. Name the action ("Signing in…", "Saving…"); the default fits any form. */
  pendingLabel?: string
}) {
  return (
    <button type="submit" className="btn btn-primary min-h-11" disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  )
}

export function FormActions({ children }: { children: ReactNode }) {
  return <div className="mt-2 flex justify-end gap-2">{children}</div>
}

export { Combobox, type ComboboxOption } from './combobox'
export { FilterField } from './filter-field'
export { foldText } from './highlight'
