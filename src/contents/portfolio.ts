// All homepage content. Every fact traces to the October 2026 CV.

export interface Entry {
  when: string
  company: string
  role: string
  points: string[]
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
}

export const HERO = {
  name: ['Pristian Budi', 'Dharmawan'],
  role: 'Backend engineer. Security and architecture.',
}

export const ABOUT: About = {
  principle:
    'The whole picture first: who it serves, why it exists, then how to build it.',
  facts: [
    { label: 'Role', value: 'Backend Engineer at ClaimMind' },
    { label: 'Experience', value: 'Almost 3 years, since February 2024' },
    { label: 'Sectors', value: 'Healthcare and pharmaceuticals' },
    {
      label: 'Focus',
      value: 'System architecture, software engineering, DevOps',
    },
    {
      label: 'Languages',
      value:
        'Bahasa Indonesia (native), English (professional), Mandarin (elementary)',
    },
  ],
  paragraphs: [
    'Builds enterprise systems for healthcare and pharmaceutical companies. Turns business requirements into multi-tenant designs and technical documentation, and has recently led work on vulnerability assessment, threat modelling, SAST and audit logging.',
    'At home in client workshops, cross-functional stakeholder work, regulatory compliance (CSV) and mentoring.',
  ],
}

export const WORK: Entry[] = [
  {
    when: 'Aug 2026 to present',
    company: 'ClaimMind',
    role: 'Backend Engineer',
    points: [
      'Started a product-wide security programme with a vulnerability assessment of core services; brought SAST and dependency scanning (Snyk) into the SDLC, hashed stored user credentials, and fixed access-control and tenant-isolation risks.',
      'Found a compliance gap in how confidential health data was handled, then designed and built a product-wide audit log and audit trail: append-only storage, data-redaction rules, per-service ingest keys and role-based access control. Running in production.',
      'Built the backend for a customer-facing analytics product, 28 API endpoints on a Trino data warehouse with fail-closed tenant isolation. Wrote the PRD, API specification and integration guide, and validated it with 288 tests against production data. Live for a 12-hospital group.',
      'Leading the solution architecture of on-premise ClaimMind inside hospitals’ own Kubernetes clusters: high-level design, licensing benchmarked against SAP, Microsoft and Splunk, a threat model with a pre-launch penetration test, and effort estimation for a 3-engineer team.',
      'Root cause analysis of production incidents, including a silent loss of PII records; documented the production architecture in the C4 model.',
    ],
  },
  {
    when: '2026 to present',
    company: 'Gaussian',
    role: 'Founding Engineer, part-time',
    points: [
      'Designing and building a self-hosted LLM routing gateway in Rust for regulated industries, informed by 16 research papers and a competitive analysis of 7 gateway products.',
      'Defining the platform architecture of a shared multi-tenant SaaS platform for the company’s products, and coordinating peer engineers’ service integration.',
      'Designing a usage-based billing system for a client’s core service; co-delivered client workshops for enterprise and state-owned (BUMN) clients.',
    ],
  },
  {
    when: 'Jun 2026 to Aug 2026',
    company: 'ClaimMind',
    role: 'Backend Engineer, part-time',
    points: [
      'Backend features and bug fixes for the core claims-processing engine.',
    ],
  },
  {
    when: 'Jun 2025 to Aug 2026',
    company: 'PT Kalbe Farma Tbk',
    role: 'Software Engineer',
    points: [
      'Technical lead for a Regulatory Document Management System through Computerised System Validation (IQ/OQ/PQ), including remediation of penetration-test findings (CSP and HTTP security headers).',
      'Led a supply chain management project from initial R&D: the data architecture and ELT pipeline across 3 business units, consolidating hundreds of thousands of raw planning records into actionable entries.',
      'Defined the product architecture and business requirements for a multi-tenant Clinical Trial Management System serving 2 subsidiaries, with the Product Manager, and prototyped its RAG pipeline (pgvector, Gemini, OpenAI).',
      'Sole engineer on an internal chatbot for a business unit of about 1,000 users; managed deployments on Azure Kubernetes Service and OpenShift.',
      'Analysed and automated business processes across 2 divisions with 150+ Power Automate flows, replacing manual approval and notification chains.',
      'Mentored 7 interns across 2 hiring cycles, built their onboarding modules, and introduced the Gunawan Protocol as a cross-project standard for agentic (AI-assisted) development.',
    ],
  },
  {
    when: 'Feb 2024 to Jun 2025',
    company: 'PT Kalbe Farma Tbk',
    role: 'Software Engineer, internship',
    points: [
      'Rebuilt the front-end architecture of a Radiology Information System across 3 major features in Next.js and Supabase; Lighthouse performance went from 20–30 to 70–90 (3–4× better).',
      'Automated cross-division workflows in Power Automate (10× faster cycle time) and created Negative Space Programming, a defensive coding standard adopted team-wide.',
    ],
  },
]

export const WHAT_I_DO: Area[] = [
  {
    name: 'System architecture',
    summary:
      'High-level and low-level design, C4 documentation, multi-tenant SaaS, licensing benchmarks and effort estimates.',
    evidence: [
      'On-premise ClaimMind inside hospitals’ own Kubernetes clusters: high-level design, licensing benchmarked against 3 vendors, effort estimate for a 3-engineer team.',
      'Product architecture for a multi-tenant Clinical Trial Management System serving 2 subsidiaries.',
      'Platform architecture for a shared multi-tenant SaaS platform at Gaussian.',
      'Production architecture of ClaimMind documented in the C4 model.',
    ],
  },
  {
    name: 'Application security',
    summary: 'Finding the gap, then building the control that closes it.',
    evidence: [
      'A product-wide security programme: vulnerability assessment, SAST and dependency scanning (Snyk), hashed credentials, tenant-isolation fixes.',
      'A product-wide audit log and audit trail for confidential health data, running in production.',
      'Fail-closed tenant isolation across 28 API endpoints, validated by 288 tests.',
      'Penetration-test findings remediated (CSP and HTTP security headers) on a validated system.',
    ],
  },
  {
    name: 'Backend and data',
    summary:
      'APIs, warehouses and pipelines, with the documents that go with them.',
    evidence: [
      '28 API endpoints on a Trino data warehouse, live for a 12-hospital group, with the PRD, API specification and integration guide.',
      'An ELT pipeline across 3 business units, turning hundreds of thousands of raw planning records into actionable entries.',
      'A self-hosted LLM routing gateway in Rust, informed by 16 research papers and 7 competing products.',
      'A usage-based billing system for a client’s core service.',
    ],
  },
  {
    name: 'Regulated delivery and people',
    summary: 'Delivery that survives an audit, and a team that grows.',
    evidence: [
      'Technical lead through Computerised System Validation (IQ/OQ/PQ).',
      '150+ Power Automate flows across 2 divisions; a 10× faster cycle time on cross-division workflows.',
      '7 interns mentored across 2 hiring cycles, with their onboarding modules.',
      'Client workshops for enterprise and state-owned (BUMN) clients.',
    ],
  },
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
      'Multi-tenant SaaS',
    ],
    usedFor:
      'On-premise ClaimMind design; the CTMS for 2 subsidiaries; Gaussian’s shared platform; C4 documentation.',
  },
  {
    name: 'Security',
    skills: [
      'Vulnerability Assessment',
      'Threat Modelling',
      'SAST and SCA (Snyk)',
      'RBAC',
      'IAM (Keycloak, OAuth 2.0/OIDC)',
      'Encryption and Hashing',
      'Audit Logging',
    ],
    usedFor:
      'ClaimMind’s security programme and audit trail; penetration-test remediation at Kalbe Farma.',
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
      'Agile/Scrum',
    ],
    usedFor:
      'Workshops for enterprise and BUMN clients; a licensing benchmark against 3 vendors; an estimate for a 3-engineer team; root cause analysis of a silent PII loss.',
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
      'Temporal',
    ],
    usedFor:
      'Trino at ClaimMind; Rust at Gaussian; AKS and OpenShift for a chatbot with about 1,000 users; Next.js and Supabase on the radiology system.',
  },
  {
    name: 'AI and compliance',
    skills: [
      'RAG',
      'Gemini',
      'Azure OpenAI',
      'Power Automate',
      'CSV (IQ/OQ/PQ)',
    ],
    usedFor:
      'A RAG prototype (pgvector, Gemini, OpenAI); CSV for a regulatory document system; 150+ Power Automate flows.',
  },
  {
    name: 'Languages',
    skills: [
      'Bahasa Indonesia (native)',
      'English (professional)',
      'Mandarin (elementary)',
    ],
  },
]

export const ORGANISATION: Entry[] = [
  {
    when: 'Aug 2023 to Jun 2024',
    company: 'Google Developer Student Clubs (GDSC) BINUS Malang',
    role: 'Chapter Lead',
    points: [
      'Grew the chapter from about 20 to 500+ members within 1 year by redesigning member onboarding and building partnerships with other universities.',
      'Led a 26-person core team across Product, Public Relations and Design; set OKRs and tracked KPIs in line with GDSC global programme standards.',
      'Organised 5 local and 3 international events with global partners, reaching 1,000+ attendees.',
    ],
  },
]

export const EDUCATION: Entry[] = [
  {
    when: 'Sep 2021 to Aug 2025',
    company: 'BINUS University',
    role: 'Bachelor of Science in Computer Science',
    points: ['Summa cum laude, GPA 3.94 / 4.00.'],
  },
]
