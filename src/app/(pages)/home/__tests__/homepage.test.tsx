import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Providers } from '@/components/providers/Providers'
import Page from '../page'

const PLANET_ORDER = [
  'About',
  'Work',
  'What I do',
  'Skills',
  'Organisation',
  'Education',
]

const renderHome = async (hash = '') => {
  window.history.replaceState(null, '', `/home${hash}`)
  const page = await Page()
  return render(<Providers>{page}</Providers>)
}

const pageSection = (name: string) =>
  within(within(screen.getByRole('main')).getByRole('region', { name }))

beforeEach(() => {
  vi.stubEnv('GITHUB_URL', 'https://github.example/me')
  vi.stubEnv('LINKEDIN_URL', 'https://linkedin.example/me')
  vi.stubEnv('EMAIL', 'me@mail.example')
  vi.stubEnv('RESUME_URL', 'https://cv.example/cv.pdf')
})
afterEach(() => vi.unstubAllEnvs())

describe('hero', () => {
  it('shows the name and one role line', async () => {
    await renderHome()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Pristian Budi Dharmawan',
      }),
    ).toBeVisible()
    expect(
      screen.getByText('Backend engineer. Security and architecture.'),
    ).toBeVisible()
  })

  it('shows a live clock in UTC+07:00', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 11, 1, 20, 4))
    await renderHome()
    expect(screen.getByText('03:04 UTC+07:00')).toBeVisible()
    vi.mocked(Date.now).mockRestore()
  })

  it('links each contact to its own address', async () => {
    await renderHome()
    const href = (name: string) =>
      screen.getAllByRole('link', { name }).map((a) => a.getAttribute('href'))
    expect(new Set(href('GitHub'))).toEqual(
      new Set(['https://github.example/me']),
    )
    expect(new Set(href('LinkedIn'))).toEqual(
      new Set(['https://linkedin.example/me']),
    )
    expect(new Set(href('Email'))).toEqual(new Set(['mailto:me@mail.example']))
    expect(new Set(href('Résumé'))).toEqual(
      new Set(['https://cv.example/cv.pdf']),
    )
  })

  it('hides a contact link that is not configured', async () => {
    vi.stubEnv('LINKEDIN_URL', '')
    await renderHome()
    expect(screen.queryByRole('link', { name: 'LinkedIn' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'GitHub' })[0]).toBeVisible()
  })
})

describe('the page below the scene', () => {
  it('lists the six sections in planet order, then contact', async () => {
    await renderHome()
    const names = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent)
    expect(names).toEqual([...PLANET_ORDER, 'Contact'])
  })

  it('offers a jump link to each section that lands on it', async () => {
    await renderHome()
    const nav = within(screen.getByRole('navigation', { name: 'Sections' }))
    const links = nav.getAllByRole('link')
    expect(links.map((a) => a.textContent)).toEqual(PLANET_ORDER)
    links.forEach((a) => {
      const target = document.querySelector(a.getAttribute('href')!)
      expect(target).toBe(screen.getByRole('region', { name: a.textContent! }))
    })
  })

  it('states the five facts in About, without a local time', async () => {
    await renderHome()
    const about = pageSection('About')
    expect(about.getAllByRole('term').map((t) => t.textContent)).toEqual([
      'Role',
      'Experience',
      'Sectors',
      'Focus',
      'Languages',
    ])
    expect(about.getByText('Almost 3 years, since February 2024')).toBeVisible()
    expect(
      about.getByText('System architecture, software engineering, DevOps'),
    ).toBeVisible()
    expect(about.queryByText(/UTC/)).toBeNull()
  })

  it('lists every role newest first, company before role', async () => {
    await renderHome()
    const work = pageSection('Work')
    const entries = work.getAllByRole('article')
    const expected = [
      ['Aug 2026 to present', 'ClaimMind', 'Backend Engineer'],
      ['2026 to present', 'Gaussian', 'Founding Engineer, part-time'],
      ['Jun 2026 to Aug 2026', 'ClaimMind', 'Backend Engineer, part-time'],
      ['Jun 2025 to Aug 2026', 'PT Kalbe Farma Tbk', 'Software Engineer'],
      [
        'Feb 2024 to Jun 2025',
        'PT Kalbe Farma Tbk',
        'Software Engineer, internship',
      ],
    ]
    expect(entries).toHaveLength(expected.length)
    entries.forEach((entry, i) => {
      const [when, company, role] = expected[i]
      const name = within(entry).getByRole('heading', { name: company })
      const title = within(entry).getByText(role)
      expect(within(entry).getByText(when)).toBeVisible()
      expect(
        name.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })
  })

  it('backs the four What I do areas with evidence', async () => {
    await renderHome()
    const areas = pageSection('What I do').getAllByRole('article')
    expect(
      areas.map((a) => within(a).getByRole('heading').textContent),
    ).toEqual([
      'System architecture',
      'Application security',
      'Backend and data',
      'Regulated delivery and people',
    ])
    areas.forEach((a) =>
      expect(within(a).getAllByRole('listitem').length).toBeGreaterThan(0),
    )
  })

  it('says where each skill group was used, except Languages', async () => {
    await renderHome()
    const groups = pageSection('Skills').getAllByRole('article')
    const used = Object.fromEntries(
      groups.map((g) => [
        within(g).getByRole('heading').textContent,
        within(g).queryByText(/^Used for:/) !== null,
      ]),
    )
    expect(used).toEqual({
      'Architecture and analysis': true,
      Security: true,
      'Consulting and delivery': true,
      Technical: true,
      'AI and compliance': true,
      Languages: false,
    })
  })

  it('shows Organisation and Education from the CV', async () => {
    await renderHome()
    const org = pageSection('Organisation')
    expect(org.getByText('Chapter Lead')).toBeVisible()
    expect(org.getByText(/20 to 500\+ members within 1 year/)).toBeVisible()
    const edu = pageSection('Education')
    expect(edu.getByRole('heading', { name: 'BINUS University' })).toBeVisible()
    expect(edu.getByText(/Summa cum laude, GPA 3.94 \/ 4.00/)).toBeVisible()
  })

  it('carries none of the dropped content', async () => {
    const { container } = await renderHome()
    expect(container.textContent).not.toMatch(
      /Weeknd|Weekend|Best Paper|case stud|Ventures|Proof|Stealth|Meridian|ChironDB|Jakarta|Indonesia(?! \()|spell|wizard/i,
    )
  })
})

describe('opening a section', () => {
  const planets = () => screen.getAllByRole('button', { name: /^Open / })
  const panel = () => screen.queryByRole('complementary')

  it('offers the six planets in order from the Sun', async () => {
    await renderHome()
    expect(planets().map((b) => b.getAttribute('aria-label'))).toEqual([
      'Open About: Profile, almost 3 years',
      'Open Work: ClaimMind, Gaussian, Kalbe Farma',
      'Open What I do: System architecture, security, backend',
      'Open Skills: 6 groups, and where each was used',
      'Open Organisation: GDSC BINUS Malang, Chapter Lead',
      'Open Education: BINUS University, summa cum laude',
    ])
  })

  it.each(PLANET_ORDER.map((name, i) => [name, i] as const))(
    'opens %s from its planet',
    async (name, i) => {
      await renderHome()
      expect(panel()).toBeNull()
      await userEvent.click(planets()[i])
      expect(panel()).toHaveAccessibleName(name)
    },
  )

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
    [
      'Close',
      () => userEvent.click(screen.getByRole('button', { name: /^Close/ })),
    ],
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

  it('opens in a named dialog on a phone', async () => {
    vi.mocked(window.matchMedia).mockImplementation(
      (query) =>
        ({
          matches: query.includes('max-width'),
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
        }) as unknown as MediaQueryList,
    )
    await renderHome()
    await userEvent.click(planets()[5])
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Education')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
