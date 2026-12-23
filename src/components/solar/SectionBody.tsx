import type { SectionId } from '@/constants/solarSystem'
import {
  ABOUT,
  EDUCATION,
  ORGANISATION,
  SKILLS,
  WHAT_I_DO,
  WORK,
  type Achievement,
  type Entry,
  type Logo,
  type Picture
} from '@/contents/portfolio'

function Tags({ items }: { items: string[] }) {
  return (
    <ul className='tags'>
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function Points({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** Decorative: the company's name follows as text. CSS picks the theme's one. */
function CompanyLogo({ name, width }: Logo) {
  return (
    <span className='logo'>
      {['dark', 'light'].map(theme => (
        <img
          key={theme}
          data-for-theme={theme}
          src={`/images/companies/${name}-${theme}.webp`}
          width={width}
          height={96}
          alt=''
        />
      ))}
    </span>
  )
}

function Figure({ caption, ...image }: Picture) {
  return (
    <figure aria-label={caption}>
      <img {...image} loading='lazy' decoding='async' />
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

/** Several roles at one company, joined by a line. Safari needs the `role`: it
 *  drops a list's meaning along with its markers. */
function Timeline({ company, roles }: Entry) {
  return (
    <ol role='list' className='timeline' aria-label={`Roles at ${company}`}>
      {roles.map(role => (
        <li key={role.when}>
          <h4>{role.title}</h4>
          <p className='when'>{role.when}</p>
          <Points items={role.points} />
        </li>
      ))}
    </ol>
  )
}

function Achievements({ items }: { items: Achievement[] }) {
  return items.map(({ name, title, detail }) => (
    <div key={name} className='achievement'>
      <h4>{name}</h4>
      <p>{title}</p>
      {detail && <p className='detail'>{detail}</p>}
    </div>
  ))
}

function Entries({ entries }: { entries: Entry[] }) {
  return entries.map(entry => {
    const { company, span, roles, logo, picture, achievements } = entry
    const [latest] = roles
    const single = roles.length === 1

    return (
      <article key={company}>
        {logo && <CompanyLogo {...logo} />}
        <p className='when'>{span ?? latest.when}</p>
        <h3>{company}</h3>
        {single && <p className='role'>{latest.title}</p>}
        {picture && <Figure {...picture} />}
        {single ? <Points items={latest.points} /> : <Timeline {...entry} />}
        {achievements && <Achievements items={achievements} />}
      </article>
    )
  })
}

function AboutBody() {
  return (
    <>
      <Figure {...ABOUT.portrait} />
      <p className='principle'>{ABOUT.principle}</p>
      <dl>
        {ABOUT.facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {ABOUT.paragraphs.map(text => (
        <p key={text}>{text}</p>
      ))}
    </>
  )
}

function WhatIDoBody() {
  return WHAT_I_DO.map(({ name, summary, evidence }) => (
    <article key={name}>
      <h3>{name}</h3>
      <p>{summary}</p>
      <Points items={evidence} />
    </article>
  ))
}

function SkillsBody() {
  return SKILLS.map(({ name, skills, usedFor }) => (
    <article key={name}>
      <h3>{name}</h3>
      <Tags items={skills} />
      {usedFor && <p>Used for: {usedFor}</p>}
    </article>
  ))
}

const BODIES: Record<SectionId, React.ReactNode> = {
  about: <AboutBody />,
  work: <Entries entries={WORK} />,
  'what-i-do': <WhatIDoBody />,
  skills: <SkillsBody />,
  organisation: <Entries entries={ORGANISATION} />,
  education: <Entries entries={EDUCATION} />
}

/** One section's content, as the panel shows it. */
export default function SectionBody({ id }: { id: SectionId }) {
  return <div className='section-body'>{BODIES[id]}</div>
}
