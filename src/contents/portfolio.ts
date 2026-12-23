// All homepage content. Every fact traces to the October 2026 CV, or to the
// owner's own records. It says what was built, never how security work is done or
// what it found: this repository is public too.

export interface Picture {
  src: string
  width: number
  height: number
  alt: string // what it shows, for those who cannot see it
  caption: string
}

/** Kept in public/images/companies as `name-dark.webp` and `name-light.webp`. */
export interface Logo {
  name: string
  width: number // at a height of 96
}

export interface Role {
  title: string
  when: string
  points: string[]
}

/** One company or school, with every role held there, newest first. */
export interface Entry {
  company: string
  span?: string // from the first role to the last, when there are several
  roles: Role[]
  logo?: Logo
  picture?: Picture
  achievements?: Achievement[]
}

/** An award or a thesis: its name leads, then the title of the work. */
export interface Achievement {
  name: string
  title: string
  detail?: string
}

export interface Area {
  name: string
  summary: string
  evidence: string[]
}

export interface SkillGroup {
  name: string
  skills: string[]
  usedFor?: string
}

export interface About {
  principle: string
  facts: { label: string; value: string }[]
  paragraphs: string[]
  portrait: Picture
}

export const HERO = {
  name: ['Pristian Budi', 'Dharmawan'],
  role: 'Backend engineer. Security and architecture.'
}

export const ABOUT: About = {
  portrait: {
    src: '/images/photos/google-visit.webp',
    width: 1040,
    height: 779,
    alt: 'Pristian in front of the Google sign, with a visitor’s badge',
    caption: 'Visiting Google’s office'
  },
  principle: 'The whole picture first: who it serves, why it exists, then how to build it.',
  facts: [
    { label: 'Role', value: 'Backend Engineer at ClaimMind' },
    { label: 'Experience', value: 'Almost 3 years, since February 2024' },
    { label: 'Sectors', value: 'Healthcare and pharmaceuticals' },
    {
      label: 'Focus',
      value: 'System architecture, software engineering, DevOps'
    },
    {
      label: 'Languages',
      value: 'Bahasa Indonesia (native), English (professional), Mandarin (elementary)'
    }
  ],
  paragraphs: [
    'Builds enterprise systems for healthcare and pharmaceutical companies. Turns business requirements into multi-tenant designs and technical documentation, and has recently led work on vulnerability assessment, threat modelling, SAST and audit logging.',
    'At home in client workshops, cross-functional stakeholder work, regulatory compliance (CSV) and mentoring.'
  ]
}

const CLAIMMIND: Logo = { name: 'claimmind', width: 361 }
const GAUSSIAN: Logo = { name: 'gaussian', width: 408 }
const KALBE: Logo = { name: 'kalbe', width: 213 }
const GDSC: Logo = { name: 'gdsc', width: 188 }

export const WORK: Entry[] = [
  {
    company: 'ClaimMind',
    logo: CLAIMMIND,
    roles: [
      {
        title: 'Backend Engineer',
        when: 'Jun 2026 to present',
        points: [
          'Started a product-wide security programme, and brought security checks into the development process.',
          'Designed and built the audit log and audit trail for confidential health data, now in production.',
          'Built the backend of a customer-facing analytics product, live for a 12-hospital group, with its API specification and integration guide.',
          'Leading the solution architecture for on-premise deployments at hospitals, from high-level design to effort estimates.',
          'Root cause analysis of production incidents, and documentation of the architecture in the C4 model.',
          'Backend features and bug fixes for the core claims-processing engine.'
        ]
      }
    ]
  },
  {
    company: 'Gaussian',
    logo: GAUSSIAN,
    roles: [
      {
        title: 'Founding Engineer',
        when: '2026 to present',
        points: [
          'Designing and building a self-hosted LLM routing gateway in Rust for regulated industries, informed by 16 research papers and a competitive analysis of 7 gateway products.',
          'Defining the platform architecture of a shared multi-tenant SaaS platform for the company’s products, and coordinating peer engineers’ service integration.',
          'Designing a usage-based billing system for a client’s core service; co-delivered client workshops for enterprise and state-owned (BUMN) clients.',
          'Running the company’s services on Kubernetes, and leading its security testing and the design of its security operations.'
        ]
      }
    ]
  },
  {
    company: 'PT Kalbe Farma Tbk',
    logo: KALBE,
    span: 'Feb 2024 to Aug 2026, 2 years 7 months',
    roles: [
      {
        title: 'Software Engineer',
        when: 'Jun 2025 to Aug 2026',
        points: [
          'Technical lead for a Regulatory Document Management System through Computerised System Validation (IQ/OQ/PQ).',
          'Led a supply chain management project from initial R&D: the data architecture and ELT pipeline across 3 business units, consolidating hundreds of thousands of raw planning records into actionable entries.',
          'Defined the product architecture and business requirements for a multi-tenant Clinical Trial Management System serving 2 subsidiaries, with the Product Manager, and prototyped its RAG pipeline (pgvector, Gemini, OpenAI).',
          'Sole engineer on an internal chatbot for a business unit of about 1,000 users; managed deployments on Azure Kubernetes Service and OpenShift.',
          'Analysed and automated business processes across 2 divisions with 150+ Power Automate flows, replacing manual approval and notification chains.',
          'Mentored 7 interns across 2 hiring cycles, built their onboarding modules, and introduced the Gunawan Protocol as a cross-project standard for agentic (AI-assisted) development.'
        ]
      },
      {
        title: 'Software Engineer, internship',
        when: 'Feb 2024 to Jun 2025',
        points: [
          'Rebuilt the front-end architecture of a Radiology Information System across 3 major features in Next.js and Supabase; Lighthouse performance went from 20–30 to 70–90 (3–4× better).',
          'Automated cross-division workflows in Power Automate (10× faster cycle time) and created Negative Space Programming, a defensive coding standard adopted team-wide.'
        ]
      }
    ]
  }
]

export const WHAT_I_DO: Area[] = [
  {
    name: 'System architecture',
    summary: 'High-level and low-level design, C4 documentation, multi-tenant SaaS and effort estimates.',
    evidence: [
      'On-premise architecture for hospitals, with high-level design and effort estimates.',
      'Product architecture for a multi-tenant Clinical Trial Management System serving 2 subsidiaries.',
      'Platform architecture for a shared multi-tenant SaaS platform at Gaussian.',
      'Production architecture documented in the C4 model.'
    ]
  },
  {
    name: 'Application security',
    summary: 'Finding the gap, then building the control that closes it.',
    evidence: [
      'Penetration testing with AI agents, guided by MITRE ATT&CK.',
      'A product-wide security programme, from assessment to checks in the development process.',
      'Audit logging for confidential health data, running in production.',
      'Multi-tenant products designed to keep each customer’s data apart.'
    ]
  },
  {
    name: 'Backend and data',
    summary: 'APIs, warehouses and pipelines, with the documents that go with them.',
    evidence: [
      'The backend of an analytics product, live for a 12-hospital group, with its API specification and integration guide.',
      'An ELT pipeline across 3 business units, turning hundreds of thousands of raw planning records into actionable entries.',
      'A self-hosted LLM routing gateway in Rust, informed by 16 research papers and 7 competing products.',
      'A usage-based billing system for a client’s core service.'
    ]
  },
  {
    name: 'Regulated delivery and people',
    summary: 'Delivery that survives an audit, and a team that grows.',
    evidence: [
      'Technical lead through Computerised System Validation (IQ/OQ/PQ).',
      '150+ Power Automate flows across 2 divisions; a 10× faster cycle time on cross-division workflows.',
      '7 interns mentored across 2 hiring cycles, with their onboarding modules.',
      'Client workshops for enterprise and state-owned (BUMN) clients.'
    ]
  }
]

export const SKILLS: SkillGroup[] = [
  {
    name: 'Architecture and analysis',
    skills: [
      'Solution Architecture',
      'System Design (HLD/LLD)',
      'Business Requirements and Process Analysis',
      'Technical Specifications and Documentation',
      'C4 Model',
      'Microservices',
      'Multi-tenant SaaS'
    ],
    usedFor:
      'On-premise design at ClaimMind; the CTMS for 2 subsidiaries; the shared platform at Gaussian; C4 documentation.'
  },
  {
    name: 'Security',
    skills: [
      'AI-assisted Penetration Testing',
      'MITRE ATT&CK',
      'Vulnerability Assessment',
      'Threat Modelling',
      'Security Operations (SOC)',
      'SAST and SCA',
      'RBAC',
      'IAM (Keycloak, OAuth 2.0/OIDC)',
      'Encryption and Hashing',
      'Audit Logging'
    ],
    usedFor: 'Security testing at Gaussian; the security programme and audit trail at ClaimMind.'
  },
  {
    name: 'Consulting and delivery',
    skills: [
      'Stakeholder Management',
      'Client Workshops',
      'Effort Estimation',
      'Competitive Analysis',
      'Root Cause Analysis',
      'SDLC',
      'Agile/Scrum'
    ],
    usedFor: 'Workshops for enterprise and BUMN clients; effort estimates; root cause analysis of production incidents.'
  },
  {
    name: 'Technical',
    skills: [
      'Python',
      'TypeScript',
      'Rust',
      'SQL',
      'FastAPI',
      'Next.js',
      'GCP (GKE)',
      'Azure (AKS)',
      'OpenShift',
      'Kubernetes',
      'Docker',
      'DevOps (CI/CD, GitHub Actions)',
      'PostgreSQL',
      'Trino',
      'Temporal'
    ],
    usedFor:
      'Analytics at ClaimMind; Rust at Gaussian; AKS and OpenShift for a chatbot with about 1,000 users; Next.js and Supabase on the radiology system.'
  },
  {
    name: 'AI and compliance',
    skills: ['RAG', 'Gemini', 'Azure OpenAI', 'Power Automate', 'CSV (IQ/OQ/PQ)'],
    usedFor:
      'A RAG prototype (pgvector, Gemini, OpenAI); CSV for a regulatory document system; 150+ Power Automate flows.'
  },
  {
    name: 'Languages',
    skills: ['Bahasa Indonesia (native)', 'English (professional)', 'Mandarin (elementary)']
  }
]

export const ORGANISATION: Entry[] = [
  {
    company: 'Google Developer Student Clubs (GDSC) BINUS Malang',
    logo: GDSC,
    roles: [
      {
        title: 'Chapter Lead',
        when: 'Aug 2023 to Jun 2024',
        points: [
          'Grew the chapter from about 20 to 500+ members within 1 year by redesigning member onboarding and building partnerships with other universities.',
          'Led a 26-person core team across Product, Public Relations and Design; set OKRs and tracked KPIs in line with GDSC global programme standards.',
          'Organised 5 local and 3 international events with global partners, reaching 1,000+ attendees.'
        ]
      }
    ]
  }
]

export const EDUCATION: Entry[] = [
  {
    company: 'BINUS University',
    picture: {
      src: '/images/photos/binus.webp',
      width: 1040,
      height: 694,
      alt: 'A BINUS building under a blue sky, its walls covered in green vines',
      caption: 'BINUS University'
    },
    roles: [
      {
        title: 'Bachelor of Science in Computer Science',
        when: 'Sep 2021 to Aug 2025',
        points: ['Major focus: Digital Creative Technology, which is full-stack software engineering.']
      }
    ],
    achievements: [
      {
        name: 'Summa Cum Laude',
        title: 'GPA 3.94 / 4.00'
      },
      {
        name: 'Best Paper Award',
        title: 'Big Data Capabilities for Hospital: A Systematic Literature Review',
        detail:
          'First author and presenter, at the 8th International Conference on Computer Science and Computational Intelligence (ICCSCI 2023), Malang.'
      },
      {
        name: 'Thesis',
        title: 'Development of Homecare Website by Nurses or Midwives as Caregiver Partners using Scrum Method',
        detail:
          'Axolotl, 2024, built in a team of 3: a web app for booking nurses and midwives for care at home. Its Random Forest model suggests a disease from 133 symptoms, with 96.6% accuracy.'
      }
    ]
  }
]
