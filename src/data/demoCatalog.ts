import type { Course, Opportunity, Organization } from '../types/index.ts';

export const DEMO_ORGANIZATIONS: Organization[] = [
  {
    id: 'demo_org_foundry_lab',
    ownerId: 'demo_system',
    name: 'Northstar Student Venture Studio (DEMO DATA)',
    category: 'incubator',
    description:
      'Sample incubator entry demonstrating how student founders connect with pre-seed mentorship, technical office hours, and demo day pitch reviews. Use Live Google Search Research or Google Places Discovery to inspect real organizations in your city.',
    country: 'United States',
    city: 'Boston',
    address: 'Example Innovation District, Boston, MA (Demo Coordinates)',
    website: '',
    placeId: '',
    lat: 42.3601,
    lng: -71.0942,
    verificationStatus: 'pending',
    isDemo: true,
    sourceLinks: [],
    researchDate: 'DEMO DATA',
  },
  {
    id: 'demo_org_civic_builders',
    ownerId: 'demo_system',
    name: 'Civic Systems Student Collective (DEMO DATA)',
    category: 'community',
    description:
      'Sample student engineering and policy community focused on open-source civic tools, weekly build nights, and peer code reviews. Register your real organization via the Organization Portal.',
    country: 'United Kingdom',
    city: 'London',
    address: 'Example Tech Quarter, London (Demo Coordinates)',
    website: '',
    placeId: '',
    lat: 51.5074,
    lng: -0.1278,
    verificationStatus: 'pending',
    isDemo: true,
    sourceLinks: [],
    researchDate: 'DEMO DATA',
  },
  {
    id: 'demo_org_applied_ai',
    ownerId: 'demo_system',
    name: 'Meridian Applied Computing Lab (DEMO DATA)',
    category: 'training_center',
    description:
      'Sample technical fellowship cohort and applied research studio helping undergraduates transition from coursework into production software and ML projects.',
    country: 'Singapore',
    city: 'Singapore',
    address: 'Example Science Hub, Singapore (Demo Coordinates)',
    website: '',
    placeId: '',
    lat: 1.3521,
    lng: 103.8198,
    verificationStatus: 'pending',
    isDemo: true,
    sourceLinks: [],
    researchDate: 'DEMO DATA',
  },
];

export const FEATURED_PARTNER_COURSES: Course[] = [
  {
    id: 'featured_banoqabil_pakistan',
    ownerId: 'featured_partner',
    orgId: 'banoqabil_pakistan',
    title: 'Bano Qabil Pakistan — 100% Free IT & Tech Skills Program',
    provider: 'Alkhidmat Foundation Pakistan · Free Youth Initiative',
    category: 'Web, App, Freelancing & Digital Skills',
    level: 'Beginner',
    durationHours: 120,
    description:
      'Flagship 100% free technical education program across Pakistan (Karachi, Lahore, Islamabad/Rawalpindi, Peshawar, and nationwide chapters) offering Web Development, Mobile App Development, Graphic Designing, Digital Marketing, E-Commerce, Python, and Cybersecurity.',
    externalUrl: 'https://banoqabil.pk',
    isInternal: false,
    isDemo: false,
    status: 'published',
    modules: [],
  },
];

export const DEMO_COURSES: Course[] = [
  {
    id: 'demo_course_systems_foundations',
    ownerId: 'demo_system',
    orgId: 'demo_org_applied_ai',
    title: 'Full-Stack Product & Systems Engineering (DEMO DATA)',
    provider: 'SCALE MAP Internal Studio (Demo Content)',
    category: 'Software Engineering',
    level: 'Beginner',
    durationHours: 12,
    description:
      'Internal demo curriculum teaching students how to scope a technical portfolio project, design REST APIs, model cloud data, and ship a working MVP.',
    externalUrl: '',
    isInternal: true,
    isDemo: true,
    status: 'published',
    modules: [
      {
        id: 'mod_1',
        title: 'Module 1: Problem Scoping & Architecture',
        lessons: [
          {
            id: 'lesson_1_1',
            title: 'Defining a Real-World Student Project Scope',
            durationMinutes: 20,
            summary:
              'Learn how to narrow a broad career interest into a shippable 2-week prototype that demonstrates engineering judgment.',
            content:
              'Strong student portfolios do not try to clone massive enterprise platforms. Instead, pick a real bottleneck faced by students, researchers, or local organizations in your city. Define one core user workflow, one persistent data model, and one measurable outcome.\n\nChecklist before writing code:\n1. Identify the exact user and problem statement.\n2. List the 3 must-have capabilities for version 1.\n3. Cut every feature that does not directly serve that core loop.\n4. Document architectural trade-offs in a concise README.',
            quiz: [
              {
                id: 'q1',
                question: 'What makes a student portfolio project stand out most to technical reviewers?',
                options: [
                  'Cloning a 50-feature app with broken core flows',
                  'Solving one focused real problem end-to-end with clear documentation',
                  'Using the most complex framework regardless of need',
                ],
                correctIndex: 1,
              },
              {
                id: 'q2',
                question: 'When scoping a 2-week MVP, what should you define first?',
                options: [
                  'Color gradient animations',
                  'Core user workflow and data model',
                  'Press release copy',
                ],
                correctIndex: 1,
              },
            ],
            assignmentPrompt:
              'Write a 3-sentence project pitch specifying your target user, the core problem, and the single measurable outcome your v1 prototype will deliver.',
          },
          {
            id: 'lesson_1_2',
            title: 'Designing Clean API Contracts & Data Schemas',
            durationMinutes: 25,
            summary:
              'Structure REST endpoints, TypeScript interfaces, and database security boundaries before implementing UI screens.',
            content:
              'Every reliable application separates public display data from private user records. Start by listing your entities, required fields, maximum string lengths, and ownership rules. On the backend, validate every request body before calling external AI or database services.',
            quiz: [
              {
                id: 'q3',
                question: 'Why should private user fields be separated from public directory records?',
                options: [
                  'To prevent accidental PII leaks in list queries',
                  'Because CSS requires separate collections',
                  'To increase client bundle size',
                ],
                correctIndex: 0,
              },
            ],
            assignmentPrompt:
              'Draft a JSON schema for one entity in your chosen project, listing required fields and who is allowed to read or update it.',
          },
        ],
      },
      {
        id: 'mod_2',
        title: 'Module 2: Shipping & Community Feedback',
        lessons: [
          {
            id: 'lesson_2_1',
            title: 'Publishing, Demoing & Reaching Out to Mentors',
            durationMinutes: 18,
            summary:
              'Package your finished project with a live link and send concise, respectful cold outreach to incubators and engineers.',
            content:
              'Once your prototype is live, reach out to local student communities, university labs, or incubators with a 4-line message: who you are, what you built (with a live link), what you learned, and one specific question you would value their perspective on.',
            assignmentPrompt:
              'Draft a 4-sentence outreach note to a mentor or community organizer sharing a project you plan to complete this month.',
          },
        ],
      },
    ],
  },
  {
    id: 'demo_course_venture_validation',
    ownerId: 'demo_system',
    orgId: 'demo_org_foundry_lab',
    title: 'Customer Discovery & Startup Validation (DEMO DATA)',
    provider: 'SCALE MAP Internal Studio (Demo Content)',
    category: 'Entrepreneurship',
    level: 'Beginner',
    durationHours: 8,
    description:
      'Internal demo course covering user interviews, hypothesis testing, and preparing competitive incubator applications.',
    externalUrl: '',
    isInternal: true,
    isDemo: true,
    status: 'published',
    modules: [
      {
        id: 'mod_v1',
        title: 'Module 1: Discovery Interviews',
        lessons: [
          {
            id: 'lesson_v_1',
            title: 'Asking Non-Leading Questions',
            durationMinutes: 15,
            summary:
              'Avoid pitching prematurely—ask about past behavior, actual workflows, and time or money already spent.',
            content:
              'Instead of asking "Would you use an app that helps students find internships?", ask "Walk me through the last time you searched for an internship—where did you look, and what took the most time?" Past facts beat hypothetical compliments.',
            quiz: [
              {
                id: 'qv1',
                question: 'Which interview question produces the most reliable insight?',
                options: [
                  'Would you pay $10/month for this idea?',
                  'Tell me about the last time you ran into this problem and how you handled it.',
                  'Don’t you think this dashboard looks clean?',
                ],
                correctIndex: 1,
              },
            ],
            assignmentPrompt:
              'List 3 specific discovery questions you could ask a peer or mentor about a problem in your field of interest.',
          },
        ],
      },
    ],
  },
];

export const DEMO_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'demo_opp_summer_fellowship',
    ownerId: 'demo_system',
    orgId: 'demo_org_foundry_lab',
    organizationName: 'Northstar Student Venture Studio (DEMO DATA)',
    title: 'Student Builder Micro-Grant & Fellowship (DEMO DATA)',
    type: 'fellowship',
    description:
      'Sample fellowship listing illustrating eligibility, timeline, and application structure. Use the Live Research panel on this page to search Google for real current scholarships, internships, and fellowships.',
    location: 'Remote / Boston, USA (Demo)',
    eligibility: 'Undergraduate or high school builders with an early prototype (Demo Criteria)',
    deadline: 'Sample Rolling Window',
    applicationInstructions:
      'Submit a brief project summary and inquiry via the Organizations portal or use Live Search Research to find real active deadlines.',
    officialUrl: '',
    sourceLinks: [],
    researchDate: 'DEMO DATA',
    isDemo: true,
    verificationStatus: 'pending',
  },
  {
    id: 'demo_opp_civic_hackathon',
    ownerId: 'demo_system',
    orgId: 'demo_org_civic_builders',
    organizationName: 'Civic Systems Student Collective (DEMO DATA)',
    title: 'Open Civic Tech Student Challenge (DEMO DATA)',
    type: 'competition',
    description:
      'Sample student team competition demonstrating how problem statements, eligibility, and team application workflows appear in SCALE MAP.',
    location: 'London / Hybrid (Demo)',
    eligibility: 'Teams of 1-4 students interested in software, data, or civic design (Demo)',
    deadline: 'Sample Cohort',
    applicationInstructions:
      'Use Live Google Search Research above to discover real competitions and official registration links.',
    officialUrl: '',
    sourceLinks: [],
    researchDate: 'DEMO DATA',
    isDemo: true,
    verificationStatus: 'pending',
  },
];
