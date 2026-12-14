import type { SectionId } from '@/constants/solarSystem'
import {
  ABOUT,
  EDUCATION,
  ORGANISATION,
  SKILLS,
  WHAT_I_DO,
  WORK,
  type Entry,
} from '@/contents/portfolio'

function Points({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function Entries({ entries }: { entries: Entry[] }) {
  return entries.map(({ when, company, role, points }) => (
    <article key={when + company}>
      <p className="when">{when}</p>
      <h3>{company}</h3>
      <p className="role">{role}</p>
      <Points items={points} />
    </article>
  ))
}

function AboutBody() {
  return (
    <>
      <p className="principle">{ABOUT.principle}</p>
      <dl>
        {ABOUT.facts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {ABOUT.paragraphs.map((text) => (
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
      <ul className="tags">
        {skills.map((skill) => (
          <li key={skill}>{skill}</li>
        ))}
      </ul>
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
  education: <Entries entries={EDUCATION} />,
}

/** One section's content, shared by the panel and the page below the scene. */
export default function SectionBody({ id }: { id: SectionId }) {
  return <div className="section-body">{BODIES[id]}</div>
}
