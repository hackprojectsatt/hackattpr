import { Type } from '@google/genai';
import { getGeminiClient } from '../config/gemini.ts';
import type {
  GroundedResearchItem,
  GroundedResearchResponse,
  ProfileAnalysisResult,
  RoadmapGenerationResult,
  StudentProfileInput,
} from '../types/index.ts';

const MODEL_NAME = 'gemini-3.5-flash-lite';
const SEARCH_MODEL_NAME = 'gemini-3.5-flash-lite';

async function withTransientRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('500') || msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastError;
}

function extractJsonBlock(text: string): string {
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }
  return text.trim();
}

export async function analyzeStudentProfile(
  profile: StudentProfileInput
): Promise<ProfileAnalysisResult> {
  const ai = getGeminiClient();

  const prompt = `Analyze this student's full profile and create a deep, realistic, individualized diagnostic.
Avoid generic advice. Every recommendation must explicitly reference their specific background, constraints, location, weekly hours, budget, and ambitions.

Student Profile:
- Name: ${profile.fullName}
- Age: ${profile.age}
- Location: ${profile.city}, ${profile.country}
- Education Level: ${profile.educationLevel} at ${profile.institution}
- Interests: ${profile.interests.join(', ') || 'Not specified'}
- Current Skills: ${profile.skills.join(', ') || 'Beginner / None listed'}
- Experience & Projects: ${profile.experienceProjects || 'None listed yet'}
- Career Ambitions: ${profile.careerAmbitions}
- Long-Term Goals: ${profile.longTermGoals}
- Weekly Time Available: ${profile.weeklyHours} hours/week
- Budget: ${profile.budget}
- Learning Style: ${profile.learningStyle}
- Current Challenges: ${profile.challenges || 'None listed'}
- Available Resources: ${profile.resourcesAvailable || 'Standard internet & laptop access'}

Provide:
1. A sharp situation summary grounded in their actual age, city, education stage, and weekly capacity.
2. Specific strengths extracted from their skills and experience.
3. How their interests intersect with viable career paths.
4. 3–4 realistic career directions with clear reasoning on WHY each fits their profile and an entry path.
5. 4–6 missing skills categorized by High, Medium, or Foundational priority, with why each gap matters.
6. Resource & constraint assessment (how to work within their budget and ${profile.weeklyHours} hrs/week).
7. 4–5 concrete immediate next steps they can execute this week.`;

  const response = await withTransientRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    config: {
      systemInstruction:
        'You are an expert student career strategist and academic mentor for SCALE MAP. Be practical, specific, encouraging, and honest about constraints.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          situationSummary: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          interestAlignment: { type: Type.STRING },
          potentialCareerDirections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                fitScoreLabel: { type: Type.STRING },
                whyItFits: { type: Type.STRING },
                entryPath: { type: Type.STRING },
              },
              required: ['title', 'fitScoreLabel', 'whyItFits', 'entryPath'],
            },
          },
          missingSkills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                priority: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['skill', 'priority', 'reason'],
            },
          },
          resourceAssessment: { type: Type.STRING },
          immediateNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'situationSummary',
          'strengths',
          'interestAlignment',
          'potentialCareerDirections',
          'missingSkills',
          'resourceAssessment',
          'immediateNextSteps',
        ],
      },
    },
  }));

  const parsed = JSON.parse(extractJsonBlock(response.text || '{}')) as Omit<
    ProfileAnalysisResult,
    'generatedAt'
  >;

  return {
    ...parsed,
    generatedAt: new Date().toISOString(),
  };
}

export async function generatePersonalizedRoadmap(
  profile: StudentProfileInput,
  analysis?: Partial<ProfileAnalysisResult>
): Promise<RoadmapGenerationResult> {
  const ai = getGeminiClient();

  const prompt = `Build an actionable, personalized Life Map & Career Roadmap for ${profile.fullName}.
Every single goal, skill, project, course type, organization type, opportunity, and milestone MUST include why it is relevant to this specific student (${profile.city}, ${profile.country}; ${profile.educationLevel}; ${profile.weeklyHours} hrs/week; budget: ${profile.budget}; style: ${profile.learningStyle}).

Profile:
- Interests: ${profile.interests.join(', ')}
- Current Skills: ${profile.skills.join(', ')}
- Experience: ${profile.experienceProjects}
- Ambitions: ${profile.careerAmbitions}
- Long-Term Goals: ${profile.longTermGoals}
- Challenges: ${profile.challenges}
- Resources: ${profile.resourcesAvailable}
${analysis?.situationSummary ? `- Prior Analysis Summary: ${analysis.situationSummary}` : ''}

Create:
- A compelling roadmap title & executive summary
- Short-term (0-3 months), medium-term (3-12 months), and long-term (1-3 years) goals
- Specific skills to learn (with estimated weeks calibrated to ${profile.weeklyHours} hrs/week)
- Concrete portfolio projects to build
- Recommended course topics/providers (within budget: ${profile.budget})
- Types of organizations/communities/incubators to contact (including local context for ${profile.city}, ${profile.country})
- Types of opportunities to explore
- 6–8 actionable weekly tasks for Week 1–2
- 6 progressive Life Map milestones ordered from 0 (Current Position) to 5 (Launch/Capstone), each with description, whyRelevant, realistic targetDate (relative to ${new Date().toISOString().split('T')[0]}), 2–4 concrete tasks, resources, relatedOrgs, and relatedCourses. Do not invent fake URLs.`;

  const response = await withTransientRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    config: {
      systemInstruction:
        'You are the SCALE MAP Roadmap Architect. Generate structured, realistic, non-generic career roadmaps calibrated to the student’s actual time, budget, and location. Never fabricate fake URLs.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          executiveSummary: { type: Type.STRING },
          situationAnalysis: { type: Type.STRING },
          careerDirections: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          shortTermGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
          mediumTermGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
          longTermGoals: { type: Type.ARRAY, items: { type: Type.STRING } },
          skillsToLearn: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                category: { type: Type.STRING },
                whyRelevant: { type: Type.STRING },
                estimatedWeeks: { type: Type.INTEGER },
              },
              required: ['name', 'category', 'whyRelevant', 'estimatedWeeks'],
            },
          },
          projectsToBuild: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                skillsApplied: { type: Type.ARRAY, items: { type: Type.STRING } },
                whyRelevant: { type: Type.STRING },
              },
              required: ['title', 'description', 'skillsApplied', 'whyRelevant'],
            },
          },
          recommendedCourses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                provider: { type: Type.STRING },
                whyRelevant: { type: Type.STRING },
                focusArea: { type: Type.STRING },
              },
              required: ['title', 'provider', 'whyRelevant', 'focusArea'],
            },
          },
          recommendedOrganizations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                type: { type: Type.STRING },
                whyRelevant: { type: Type.STRING },
                suggestedOutreach: { type: Type.STRING },
              },
              required: ['name', 'type', 'whyRelevant', 'suggestedOutreach'],
            },
          },
          recommendedOpportunities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: { type: Type.STRING },
                whyRelevant: { type: Type.STRING },
                nextAction: { type: Type.STRING },
              },
              required: ['title', 'category', 'whyRelevant', 'nextAction'],
            },
          },
          weeklyTasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                week: { type: Type.INTEGER },
                task: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
                completed: { type: Type.BOOLEAN },
              },
              required: ['id', 'week', 'task', 'estimatedHours', 'completed'],
            },
          },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                orderIndex: { type: Type.INTEGER },
                phase: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                whyRelevant: { type: Type.STRING },
                targetDate: { type: Type.STRING },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      label: { type: Type.STRING },
                      completed: { type: Type.BOOLEAN },
                    },
                    required: ['id', 'label', 'completed'],
                  },
                },
                resources: { type: Type.ARRAY, items: { type: Type.STRING } },
                relatedOrgs: { type: Type.ARRAY, items: { type: Type.STRING } },
                relatedCourses: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'orderIndex',
                'phase',
                'title',
                'description',
                'whyRelevant',
                'targetDate',
                'tasks',
                'resources',
                'relatedOrgs',
                'relatedCourses',
              ],
            },
          },
        },
        required: [
          'title',
          'executiveSummary',
          'situationAnalysis',
          'careerDirections',
          'missingSkills',
          'shortTermGoals',
          'mediumTermGoals',
          'longTermGoals',
          'skillsToLearn',
          'projectsToBuild',
          'recommendedCourses',
          'recommendedOrganizations',
          'recommendedOpportunities',
          'weeklyTasks',
          'milestones',
        ],
      },
    },
  }));

  const parsed = JSON.parse(extractJsonBlock(response.text || '{}')) as RoadmapGenerationResult;
  return parsed;
}

export async function researchWithGoogleSearch(params: {
  query: string;
  category: string;
  location?: string;
}): Promise<GroundedResearchResponse> {
  const ai = getGeminiClient();
  const researchDate = new Date().toISOString().split('T')[0];

  const prompt = `Use Google Search to research real, current information as of ${researchDate}.
Query: "${params.query}"
Category: "${params.category}"
${params.location ? `Target Location: "${params.location}"` : ''}

CRITICAL ACCURACY RULES:
1. Only include REAL organizations, student communities, incubators, training programs, scholarships, courses, competitions, internships, or entrepreneurship opportunities verified through Google Search results.
2. NEVER invent organizations, official websites, eligibility criteria, or deadlines.
3. If an eligibility requirement, deadline, or location is not explicitly confirmed in the search results, write "Not confirmed in search results — verify on official website".
4. Return a valid JSON object inside a \`\`\`json code block matching this exact structure:
{
  "summary": "Brief factual synthesis of what was found",
  "items": [
    {
      "name": "Official organization, program, course, or opportunity name",
      "category": "${params.category}",
      "description": "Concise factual description",
      "officialWebsite": "Exact official URL from search results or empty string",
      "sourceLinks": ["URLs from search results"],
      "location": "City/Country or Online/Global if stated",
      "eligibility": "Eligibility requirements from search results or Not confirmed",
      "applicationInstructions": "How to apply or get started based on search results",
      "deadline": "Deadline if stated or Rolling / Check official site",
      "researchDate": "${researchDate}"
    }
  ]
}`;

  const response = await withTransientRetry(() =>
    ai.models.generateContent({
      model: SEARCH_MODEL_NAME,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction:
          'You are a factual research analyst for SCALE MAP. Always ground every claim in Google Search results. Never hallucinate URLs, dates, or organizations.',
      },
    })
  );

  const rawChunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const groundingChunks = rawChunks
    .map((chunk) => ({
      title: chunk.web?.title || 'Verified Search Source',
      uri: chunk.web?.uri || '',
    }))
    .filter((c) => Boolean(c.uri));

  const rawText = response.text || '';
  let summary = '';
  let items: GroundedResearchItem[] = [];

  try {
    const parsed = JSON.parse(extractJsonBlock(rawText)) as {
      summary?: string;
      items?: Partial<GroundedResearchItem>[];
    };
    summary = parsed.summary || '';
    items = (parsed.items || []).map((item) => ({
      name: item.name || 'Unnamed Result',
      category: item.category || params.category,
      description: item.description || '',
      officialWebsite: item.officialWebsite || '',
      sourceLinks: Array.isArray(item.sourceLinks)
        ? item.sourceLinks
        : groundingChunks.slice(0, 2).map((c) => c.uri),
      location: item.location || 'See official website',
      eligibility: item.eligibility || 'Check official site for eligibility',
      applicationInstructions:
        item.applicationInstructions || 'Visit official website to apply',
      deadline: item.deadline || 'Check official website',
      researchDate,
    }));
  } catch {
    summary = rawText;
    items = [];
  }

  return {
    query: params.query,
    category: params.category,
    summary,
    items,
    groundingChunks,
    researchDate,
  };
}
