import { PLANETS } from '@/constants/solarSystem'
import { contactLinks, type SocialLinks } from '@/lib/contact-links'
import ContactLinks from './ContactLinks'
import SectionBody from './SectionBody'

/** Everything the scene holds, as one plain page in planet order. */
export default function ReadingPage({ links }: { links: SocialLinks }) {
  return (
    <div className="reading">
      <nav aria-label="Sections">
        {PLANETS.map(({ id, section, accent }) => (
          <a key={id} href={`#read-${id}`}>
            <i style={{ background: accent }} aria-hidden="true" />
            {section}
          </a>
        ))}
      </nav>
      {PLANETS.map(({ id, section }) => (
        <section
          key={id}
          id={`read-${id}`}
          aria-labelledby={`read-${id}-title`}
        >
          <h2 id={`read-${id}-title`}>{section}</h2>
          <SectionBody id={id} />
        </section>
      ))}
      {contactLinks(links).length > 0 && (
        <section id="contact" aria-labelledby="contact-title">
          <h2 id="contact-title">Contact</h2>
          <div className="contact">
            <ContactLinks links={links} />
          </div>
        </section>
      )}
      <footer>
        Planet textures:{' '}
        <a href="https://www.solarsystemscope.com/textures/" rel="noopener">
          Solar System Scope
        </a>
        , CC BY 4.0
      </footer>
    </div>
  )
}
