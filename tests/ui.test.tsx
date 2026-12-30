import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { App } from '../src/app/App'
import { db } from '../src/data/db'
import { updateSettings } from '../src/data/repo'

beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  window.scrollTo = () => {}
  await db.open()
  await updateSettings({ onboarded: true })
})

describe('logging from the interface', () => {
  it('previews the affected goals and saves one record on a double click', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click((await screen.findAllByRole('button', { name: 'Log activity' }, { timeout: 4000 }))[0]!)
    const picker = await screen.findByRole('dialog')
    await user.click(within(picker).getByRole('button', { name: 'Yoga & Recovery' }))

    const form = await screen.findByRole('dialog')
    for (const id of ['S07', 'E07', 'B07']) expect(within(form).getByText(id)).toBeInTheDocument()
    await user.dblClick(within(form).getByRole('button', { name: 'Save as done' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await db.logs.count()).toBe(1)
  })
})
