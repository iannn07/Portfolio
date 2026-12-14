import HomepageClient from './HomepageClient'
import { getSocialLinks } from '@/actions/social-links'
import ReadingPage from '@/components/solar/ReadingPage'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const links = await getSocialLinks()

  return (
    <main>
      <HomepageClient links={links} />
      <ReadingPage links={links} />
    </main>
  )
}
