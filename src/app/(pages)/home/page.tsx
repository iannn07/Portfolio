import HomepageClient from './HomepageClient'
import { getSocialLinks } from '@/actions/social-links'
import ReadingPage from '@/components/solar/ReadingPage'
import { INTRO_SCRIPT } from '@/lib/intro'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const links = await getSocialLinks()

  return (
    <main>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <HomepageClient links={links} />
      <ReadingPage links={links} />
    </main>
  )
}
