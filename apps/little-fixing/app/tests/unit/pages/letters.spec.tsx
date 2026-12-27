import type { Save } from '@ld/little-fixing-core'
import { letterWords } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KITCHEN, winterSave } from '../after-the-light'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(() => standInCanvas())
afterEach(cleanup)

const CHAPTER = 'chapter:other-light'
const words = letterWords(CHAPTER)!
const openMat = (letters: Save['letters']) => openPage({ kind: 'letters' }, { save: winterSave([], { letters }), here: KITCHEN })
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

describe('the mat inside the front door', () => {
  it('has a new letter open on it already, all of it, with who it is from', () => {
    // 1. Set up: one has come this morning

    // 2. Do one thing: pick it up
    openMat([{ id: CHAPTER, day: 57 }])

    // 3. Check: what it is about, every word of it, and who wrote it
    screen.getByRole('dialog', { name: words.about })
    expect([...document.querySelectorAll('.lf-post-paper p')].map(({ textContent }) => textContent)).toEqual([...words.says, words.from])
  })

  it('keeps a letter once it has been read, and you can read it again', () => {
    // 1. Set up: read it, and come back to the mat
    const { shown, session } = openMat([{ id: CHAPTER, day: 57 }])
    press('Keep it')
    const after = shown()
    cleanup()
    openPage({ kind: 'letters' }, { save: session.kept().save, here: KITCHEN })
    screen.getByRole('list', { name: 'Your letters' })

    // 2. Do one thing: pick it out of the pile
    press(new RegExp(words.about))

    // 3. Check: the page had shut, nothing was waiting, and here is the very same letter, which goes back on the pile
    expect(after.page).toBeNull()
    expect(after.save.letters).toEqual([{ id: CHAPTER, day: 57, isRead: true }])
    screen.getByText(words.says[0]!)
    press('Back to the pile')
    screen.getByRole('list', { name: 'Your letters' })
  })

  it('has something to say when there has never been a letter', () => {
    // 1. Set up: nothing has ever come
    openMat([])

    // 2. Do one thing: look at it
    const said = screen.getByText(/nothing on the mat/).textContent

    // 3. Check: it says so, and there is a way back
    expect(said).toBe('There’s nothing on the mat but the mat.')
    screen.getByRole('button', { name: 'Step back' })
  })
})
