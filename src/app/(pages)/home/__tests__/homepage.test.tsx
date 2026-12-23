import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Providers } from '@/components/providers/Providers'
import Page from '../page'

const PLANET_ORDER = ['About', 'Work', 'What I do', 'Skills', 'Organisation', 'Education']

const renderHome = async (hash = '') => {
  window.history.replaceState(null, '', `/home${hash}`)
  const page = await Page()

  return render(<Providers>{page}</Providers>)
}

const section = (name: string) => within(screen.getByRole('complementary', { name }))

beforeEach(() => {
  localStorage.clear()
  vi.stubEnv('GITHUB_URL', 'https://github.example/me')
  vi.stubEnv('LINKEDIN_URL', 'https://linkedin.example/me')
  vi.stubEnv('EMAIL', 'me@mail.example')
  vi.stubEnv('RESUME_URL', 'https://cv.example/cv.pdf')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('hero', () => {
  it('shows the name and one role line', async () => {
    await renderHome()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Pristian Budi Dharmawan'
      })
    ).toBeVisible()
    expect(screen.getByText('Backend engineer. Security and architecture.')).toBeVisible()
  })

  it('shows a live clock in UTC+07:00', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 11, 1, 20, 4))
    await renderHome()
    expect(screen.getByText('03:04 UTC+07:00')).toBeVisible()
    vi.mocked(Date.now).mockRestore()
  })

  it('links each contact to its own address', async () => {
    await renderHome()
    const href = (name: string) => screen.getAllByRole('link', { name }).map(a => a.getAttribute('href'))

    expect(new Set(href('GitHub'))).toEqual(new Set(['https://github.example/me']))
    expect(new Set(href('LinkedIn'))).toEqual(new Set(['https://linkedin.example/me']))
    expect(new Set(href('Email'))).toEqual(new Set(['mailto:me@mail.example']))
    expect(new Set(href('Résumé'))).toEqual(new Set(['https://cv.example/cv.pdf']))
  })

  it('hides a contact link that is not configured', async () => {
    vi.stubEnv('LINKEDIN_URL', '')
    await renderHome()
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'GitHub' })[0]).toBeVisible()
  })
})

const planets = () => screen.getAllByRole('button', { name: /^Open / })
const panel = () => screen.queryByRole('complementary')

const onPhone = () =>
  vi.mocked(window.matchMedia).mockImplementation(
    query =>
      ({
        matches: query.includes('max-width'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn()
      }) as unknown as MediaQueryList
  )

describe('the content of each section', () => {
  it('is a single screen: the content stays in the panels', async () => {
    await renderHome()
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([])
    expect(screen.queryByText('Chapter Lead')).toBeNull()
  })

  it('states the five facts in About, without a local time', async () => {
    await renderHome('#about')
    const about = section('About')

    expect(about.getAllByRole('term').map(t => t.textContent)).toEqual([
      'Role',
      'Experience',
      'Sectors',
      'Focus',
      'Languages'
    ])
    expect(about.getByText('Almost 3 years, since February 2024')).toBeVisible()
    expect(about.getByText('System architecture, software engineering, DevOps')).toBeVisible()
    expect(about.queryByText(/UTC/)).toBeNull()
  })

  it('shows each company once, newest first, company before role', async () => {
    await renderHome('#work')
    const entries = section('Work').getAllByRole('article')

    const expected = [
      ['Jun 2026 to present', 'ClaimMind', 'Backend Engineer'],
      ['2026 to present', 'Gaussian', 'Founding Engineer'],
      ['Feb 2024 to Aug 2026, 2 years 7 months', 'PT Kalbe Farma Tbk', 'Software Engineer']
    ]

    expect(entries).toHaveLength(expected.length)
    entries.forEach((entry, i) => {
      const [when, company, role] = expected[i]
      const name = within(entry).getByRole('heading', { name: company })
      const title = within(entry).getByText(role)

      expect(within(entry).getByText(when)).toBeVisible()
      expect(name.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(entry).not.toHaveTextContent(/part-time/i)
    })
  })

  it('puts several roles at one company on a timeline, newest first', async () => {
    await renderHome('#work')
    const kalbe = within(section('Work').getAllByRole('article')[2])
    const roles = within(kalbe.getByRole('list', { name: 'Roles at PT Kalbe Farma Tbk' }))

    expect(roles.getAllByRole('heading').map(heading => heading.textContent)).toEqual([
      'Software Engineer',
      'Software Engineer, internship'
    ])
    expect(roles.getByText('Jun 2025 to Aug 2026')).toBeVisible()
    expect(roles.getByText('Feb 2024 to Jun 2025')).toBeVisible()
  })

  it('shows the breadth of the work at Gaussian in its points, not in tags', async () => {
    await renderHome('#work')
    const gaussian = within(section('Work').getAllByRole('article')[1])

    for (const area of [/LLM routing gateway in Rust/, /multi-tenant SaaS/, /billing system/, /Kubernetes.*security/]) {
      expect(gaussian.getByText(area)).toBeVisible()
    }

    expect(gaussian.getAllByRole('list')).toHaveLength(1)
  })

  // What was built may be told; how security work is done, and what it found, not.
  it.each(['#work', '#what-i-do', '#skills'])('keeps internal details out of %s', async hash => {
    await renderHome(hash)
    expect(document.querySelector('.section-body')).not.toHaveTextContent(
      /PII|hashed|compliance gap|findings|runbook|test cases|fail-closed|Snyk|rules of engagement/i
    )
  })

  it('names AI-assisted penetration testing', async () => {
    await renderHome('#what-i-do')
    expect(section('What I do').getByText(/Penetration testing with AI agents/)).toBeVisible()
  })

  it('leads with each award, then what it was for', async () => {
    await renderHome('#education')
    const education = section('Education')

    const expected = [
      ['Summa Cum Laude', 'GPA 3.94 / 4.00'],
      ['Best Paper Award', 'Big Data Capabilities for Hospital: A Systematic Literature Review'],
      ['Thesis', 'Development of Homecare Website by Nurses or Midwives as Caregiver Partners using Scrum Method']
    ]

    expect(education.getAllByRole('heading', { level: 4 }).map(h => h.textContent)).toEqual(
      expected.map(([name]) => name)
    )

    for (const [name, title] of expected) {
      expect(education.getByRole('heading', { name }).nextElementSibling).toHaveTextContent(title)
    }

    expect(education.queryByText(/Dino Park/)).toBeNull()
  })

  it('names the major focus', async () => {
    await renderHome('#education')
    expect(section('Education').getByText(/Digital Creative Technology.*full-stack software engineering/)).toBeVisible()
  })

  it('backs the four What I do areas with evidence', async () => {
    await renderHome('#what-i-do')
    const areas = section('What I do').getAllByRole('article')

    expect(areas.map(a => within(a).getByRole('heading').textContent)).toEqual([
      'System architecture',
      'Application security',
      'Backend and data',
      'Regulated delivery and people'
    ])
    areas.forEach(a => expect(within(a).getAllByRole('listitem').length).toBeGreaterThan(0))
  })

  it('says where each skill group was used, except Languages', async () => {
    await renderHome('#skills')
    const groups = section('Skills').getAllByRole('article')

    const used = Object.fromEntries(
      groups.map(g => [within(g).getByRole('heading').textContent, within(g).queryByText(/^Used for:/) !== null])
    )

    expect(used).toEqual({
      'Architecture and analysis': true,
      Security: true,
      'Consulting and delivery': true,
      Technical: true,
      'AI and compliance': true,
      Languages: false
    })
  })

  it('shows Organisation and Education from the CV', async () => {
    await renderHome('#organisation')
    const org = section('Organisation')

    expect(org.getByText('Chapter Lead')).toBeVisible()
    expect(org.getByText(/20 to 500\+ members within 1 year/)).toBeVisible()
    await userEvent.keyboard('6')
    const edu = section('Education')

    expect(edu.getByRole('heading', { name: 'BINUS University' })).toBeVisible()
    expect(edu.getByText('GPA 3.94 / 4.00')).toBeVisible()
  })

  it('shows each company by its logo, for either theme', async () => {
    await renderHome('#work')

    const logos = section('Work')
      .getAllByRole('article')
      .map(entry => [...entry.querySelectorAll('img')].map(img => img.getAttribute('src')))

    expect(logos).toEqual(
      ['claimmind', 'gaussian', 'kalbe'].map(name => [
        `/images/companies/${name}-dark.webp`,
        `/images/companies/${name}-light.webp`
      ])
    )
  })

  it('shows the student club by its logo alone', async () => {
    await renderHome('#organisation')
    const images = [...section('Organisation').getByRole('article').querySelectorAll('img')]

    expect(images.map(img => img.getAttribute('src'))).toEqual([
      '/images/companies/gdsc-dark.webp',
      '/images/companies/gdsc-light.webp'
    ])
  })

  it.each([
    ['#about', 'About', /in front of the Google sign/, 'Visiting Google’s office'],
    ['#education', 'Education', /BINUS building/, 'BINUS University']
  ])('illustrates %s with a described and captioned picture', async (hash, name, alt, caption) => {
    await renderHome(hash)
    const figure = section(name).getByRole('figure', { name: caption })

    expect(within(figure).getByRole('img', { name: alt })).toBeVisible()
  })

  it.each(PLANET_ORDER.map((name, i) => [name, String(i + 1)]))(
    'carries none of the dropped content in %s',
    async (_, key) => {
      const { container } = await renderHome()

      await userEvent.keyboard(key)
      expect(container.textContent).not.toMatch(
        /Weeknd|Weekend|case stud|Ventures|Proof|Stealth|Meridian|ChironDB|Jakarta|spell|wizard/i
      )
    }
  )
})

describe('opening a section', () => {
  it('offers the six planets in order from the Sun', async () => {
    await renderHome()
    expect(planets().map(b => b.getAttribute('aria-label'))).toEqual([
      'Open About: Profile, almost 3 years',
      'Open Work: ClaimMind, Gaussian, Kalbe Farma',
      'Open What I do: System architecture, security, backend',
      'Open Skills: 6 groups, and where each was used',
      'Open Organisation: GDSC BINUS Malang, Chapter Lead',
      'Open Education: BINUS University, summa cum laude'
    ])
  })

  it.each(PLANET_ORDER.map((name, i) => [name, i] as const))('opens %s from its planet', async (name, i) => {
    await renderHome()
    expect(panel()).toBeNull()
    await userEvent.click(planets()[i])
    expect(panel()).toHaveAccessibleName(name)
  })

  it('opens the section named in a deep link', async () => {
    await renderHome('#work')
    expect(panel()).toHaveAccessibleName('Work')
    expect(within(panel()!).getAllByText('ClaimMind')[0]).toBeVisible()
  })

  it('ignores a hash that names no section', async () => {
    await renderHome('#nothing')
    expect(panel()).toBeNull()
  })

  it('puts the open section in the address, and Back closes it', async () => {
    await renderHome()
    await userEvent.click(planets()[1])
    expect(window.location.hash).toBe('#work')
    window.history.back()
    await waitFor(() => expect(panel()).toBeNull())
    expect(window.location.hash).toBe('')
  })

  it.each([
    ['Esc', () => userEvent.keyboard('{Escape}')],
    ['Close', () => userEvent.click(screen.getByRole('button', { name: /^Close/ }))]
  ])('closes a deep-linked section with %s', async (_, close) => {
    await renderHome('#skills')
    await close()
    await waitFor(() => expect(panel()).toBeNull())
    expect(window.location.hash).toBe('')
  })

  it('goes back only once when Close is pressed twice quickly', async () => {
    // jsdom merges quick back() calls, where a browser would leave the site.
    const back = vi.spyOn(window.history, 'back')

    await renderHome()
    await userEvent.click(planets()[1])
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(back).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(panel()).toBeNull())
    back.mockRestore()
  })
})

describe('previews', () => {
  const teaser = () => screen.queryByText('ClaimMind, Gaussian, Kalbe Farma')

  it('shows a teaser while the pointer is on a label', async () => {
    await renderHome()
    expect(teaser()).toBeNull()
    await userEvent.hover(planets()[1])
    await waitFor(() => expect(teaser()).toBeVisible())
    await userEvent.unhover(planets()[1])
    await waitFor(() => expect(teaser()).toBeNull())
  })

  it('shows the same teaser on keyboard focus', async () => {
    await renderHome()
    while (document.activeElement !== planets()[1]) await userEvent.tab()
    expect(teaser()).toBeVisible()
    await userEvent.tab()
    expect(teaser()).toBeNull()
  })

  it('does not bring a keyboard preview back after the pointer took over', async () => {
    await renderHome()
    while (document.activeElement !== planets()[1]) await userEvent.tab()
    expect(teaser()).toBeVisible()
    await userEvent.hover(planets()[3])
    await waitFor(() => expect(teaser()).toBeNull())
    await userEvent.unhover(planets()[3])
    await new Promise(done => setTimeout(done, 100))
    expect(teaser()).toBeNull()
  })

  it('follows Tab even while the mouse rests on another planet', async () => {
    await renderHome()
    await userEvent.hover(planets()[3])
    const skills = '6 groups, and where each was used'

    await waitFor(() => expect(screen.queryByText(skills)).toBeVisible())
    while (document.activeElement !== planets()[1]) await userEvent.tab()
    expect(teaser()).toBeVisible()
    expect(screen.queryByText(skills)).toBeNull()
  })

  it('leaves no preview open after a mouse click and close', async () => {
    // Chrome calls focus returned from a removed panel :focus-visible, even
    // after a mouse click; jsdom does not.
    const matches = Element.prototype.matches

    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector === ':focus-visible' || matches.call(this, selector)
    })
    const user = userEvent.setup()

    await renderHome()
    await user.click(planets()[1])
    await user.click(screen.getByRole('button', { name: /^Close/ }))
    await waitFor(() => expect(planets()[1]).toHaveFocus())
    expect(teaser()).toBeNull()
  })
})

describe('moving between sections', () => {
  it.each(PLANET_ORDER.map((name, i) => [String(i + 1), name]))('opens with key %s: %s', async (key, name) => {
    await renderHome()
    await userEvent.keyboard(key)
    expect(panel()).toHaveAccessibleName(name)
  })

  it('leaves browser shortcuts alone', async () => {
    await renderHome()
    await userEvent.keyboard('{Control>}1{/Control}')
    expect(panel()).toBeNull()
  })

  it('walks all six with Next and wraps', async () => {
    await renderHome('#about')
    const seen: (string | null)[] = []

    for (let i = 0; i < 6; i++) {
      const next = screen.getByRole('button', { name: /^Next section/ })
      const promised = next.getAttribute('aria-label')!.split(': ')[1]

      await userEvent.click(next)
      expect(panel()).toHaveAccessibleName(promised)
      seen.push(promised)
    }

    expect(seen).toEqual([...PLANET_ORDER.slice(1), 'About'])
  })

  it('wraps backwards with Previous', async () => {
    await renderHome('#about')
    await userEvent.click(screen.getByRole('button', { name: 'Previous section: Education' }))
    expect(panel()).toHaveAccessibleName('Education')
  })

  it('walks with the arrow keys only while a section is open', async () => {
    await renderHome()
    await userEvent.keyboard('{ArrowRight}')
    expect(panel()).toBeNull()
    await userEvent.keyboard('2{ArrowRight}')
    expect(panel()).toHaveAccessibleName('What I do')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(panel()).toHaveAccessibleName('About')
  })

  it('moves focus into the panel, then back to the label it came from', async () => {
    await renderHome()
    planets()[2].focus()
    await userEvent.keyboard('{Enter}')
    expect(panel()).toContainElement(document.activeElement as HTMLElement)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(planets()[2]).toHaveFocus())
  })

  it('focuses the panel again when one reopens while the last is leaving', async () => {
    await renderHome()
    await userEvent.keyboard('1{Escape}')
    await waitFor(() => expect(planets()[0]).toHaveFocus())
    await userEvent.keyboard('2')
    expect(panel()).toHaveAccessibleName('Work')
    expect(panel()).toContainElement(document.activeElement as HTMLElement)
  })

  it('keeps a section picked while the last one is still closing', async () => {
    await renderHome()
    await userEvent.keyboard('1')
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.keyDown(window, { key: '2' })
    await new Promise(done => setTimeout(done, 400))
    expect(panel()).toHaveAccessibleName('Work')
    expect(window.location.hash).toBe('#work')
  })

  it('names the controls until a section has been opened', async () => {
    await renderHome()
    const hint = () => screen.queryByText(/Pick a planet, or press/)

    expect(hint()).toHaveTextContent('Pick a planet, or press 1–6')
    await userEvent.keyboard('1{Escape}')
    await waitFor(() => expect(panel()).toBeNull())
    expect(hint()).toBeNull()
  })
})

describe('the guide', () => {
  const guide = () => screen.queryByRole('dialog', { name: 'This solar system is my portfolio' })
  const row = (name: RegExp) => within(guide()!).getByRole('button', { name })

  it('explains the planets on the first visit, without taking the focus', async () => {
    await renderHome()
    expect(guide()).toBeVisible()
    expect(document.activeElement).toBe(document.body)
    PLANET_ORDER.forEach(name => expect(row(new RegExp(name))).toBeVisible())
  })

  it('opens a section from its row, and is done then', async () => {
    await renderHome()
    await userEvent.click(row(/Venus.*Work/))
    expect(panel()).toHaveAccessibleName('Work')
    expect(guide()).toBeNull()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(panel()).toBeNull())
    expect(guide()).toBeNull()
  })

  it('points out the planet of the row under the pointer', async () => {
    await renderHome()
    await userEvent.hover(row(/Venus.*Work/))
    expect(screen.getByText('ClaimMind, Gaussian, Kalbe Farma')).toBeVisible()
  })

  it.each([
    ['its button', () => userEvent.click(screen.getByRole('button', { name: 'Got it' }))],
    ['Esc', () => userEvent.keyboard('{Escape}')]
  ])('closes with %s, stays away on the next visit, and can be called back', async (_, close) => {
    const { unmount } = await renderHome()

    await close()
    expect(guide()).toBeNull()
    unmount()
    await renderHome()
    expect(guide()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Guide' }))
    expect(guide()).toBeVisible()
  })

  it('lets go of the planet it pointed out when it closes', async () => {
    await renderHome()
    await userEvent.hover(row(/Venus.*Work/))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByText('ClaimMind, Gaussian, Kalbe Farma')).toBeNull()
  })

  it('hands the keyboard back to the Guide button', async () => {
    await renderHome()
    row(/Mars.*Skills/).focus()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Guide' })).toHaveFocus()
  })

  it('greets phone visitors too', async () => {
    onPhone()
    await renderHome()
    expect(guide()).toBeVisible()
  })
})

describe('the game behind the Sun', () => {
  const invitation = () => screen.getByRole('link', { name: /behind the Sun/ })

  it('is announced by a link that anyone can reach', async () => {
    await renderHome()
    expect(invitation()).toBeVisible()
    expect(invitation()).toHaveAttribute('href', '/play')
    expect(invitation()).toHaveTextContent('Press 0')
  })

  it('opens with key 0, but not while a section is open', async () => {
    await renderHome()
    const opened = vi.fn((e: Event) => e.preventDefault())

    invitation().addEventListener('click', opened)
    await userEvent.keyboard('0')
    expect(opened).toHaveBeenCalledOnce()
    await userEvent.keyboard('20')
    expect(opened).toHaveBeenCalledOnce()
  })

  it('stays announced after the visitor has opened a section', async () => {
    await renderHome()
    await userEvent.keyboard('1{Escape}')
    await waitFor(() => expect(panel()).toBeNull())
    expect(invitation()).toBeVisible()
  })

  it('is announced on phones too', async () => {
    onPhone()
    await renderHome()
    expect(invitation()).toHaveAttribute('href', '/play')
  })
})

describe('on a phone', () => {
  const dialog = () => screen.queryByRole('dialog', { name: 'Education' })

  it('offers a button per section and the contact links', async () => {
    onPhone()
    await renderHome()
    expect(planets().map(b => b.textContent)).toEqual(PLANET_ORDER)
    expect(screen.getAllByRole('link', { name: 'GitHub' })[0]).toBeVisible()
  })

  it('centres the planets between the name and the dock', async () => {
    onPhone()
    const measure = Element.prototype.getBoundingClientRect

    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.matches('.system-space') ? new DOMRect(0, 100, 800, 200) : measure.call(this)
    })
    await renderHome()
    const played = vi.fn((e: Event) => e.preventDefault())

    screen.getByRole('link', { name: /behind the Sun/ }).addEventListener('click', played)
    await waitFor(() => {
      fireEvent.click(document.querySelector('.system > *')!, { clientX: 400, clientY: 200 })
      expect(played).toHaveBeenCalled() // the Sun is there
    })
  })

  // Anything that comes or goes would resize the planets' space mid-flight.
  it('keeps the page behind an open section as it was', async () => {
    onPhone()
    await renderHome()
    const link = screen.getByRole('link', { name: /behind the Sun/ })

    await userEvent.click(planets()[5])
    expect(dialog()).not.toBeNull()
    expect(link).toBeInTheDocument()
  })

  it('opens a section as a named modal dialog', async () => {
    onPhone()
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')

    await renderHome()
    await userEvent.click(planets()[5])
    expect(dialog()).toHaveAccessibleName('Education')
    expect(showModal).toHaveBeenCalledOnce()
  })

  it.each([
    ['Esc', () => userEvent.keyboard('{Escape}')],
    ['the button', () => userEvent.click(screen.getByRole('button', { name: /^Close/ }))],
    ['the phone’s own Back gesture', () => fireEvent(dialog()!, new Event('close'))],
    ['the backdrop', () => userEvent.click(dialog()!)]
  ])('closes with %s and returns focus', async (_, close) => {
    onPhone()
    await renderHome()
    await userEvent.click(planets()[5])
    await close()
    await waitFor(() => expect(dialog()).toBeNull())
    expect(planets()[5]).toHaveFocus()
  })
})

describe('without WebGL', () => {
  it('skips the intro and shows the name', async () => {
    document.documentElement.dataset.intro = 'waiting'
    await renderHome()
    await waitFor(() => expect(document.documentElement.dataset.intro).toBeUndefined())
  })
})
