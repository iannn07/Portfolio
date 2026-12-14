export interface SocialLinks {
  github?: string
  linkedin?: string
  email?: string
  resume?: string
}

/** Only the configured links: a missing value hides its link. */
export function contactLinks({ github, linkedin, email, resume }: SocialLinks) {
  return [
    { label: 'GitHub', href: github },
    { label: 'LinkedIn', href: linkedin },
    { label: 'Email', href: email && `mailto:${email}` },
    { label: 'Résumé', href: resume },
  ].filter((link): link is { label: string; href: string } => !!link.href)
}
