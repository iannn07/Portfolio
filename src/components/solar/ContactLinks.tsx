import { contactLinks, type SocialLinks } from '@/lib/contact-links'

export default function ContactLinks({ links }: { links: SocialLinks }) {
  return contactLinks(links).map(({ label, href }) => (
    <a
      key={label}
      href={href}
      target={href.startsWith('mailto:') ? undefined : '_blank'}
      rel="noopener noreferrer"
    >
      {label}
    </a>
  ))
}
