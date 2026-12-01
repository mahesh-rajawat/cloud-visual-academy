import type { AttemptSummary } from './api'
import type { ProgressData } from '../hooks/useProgress'
import { domainMastery, studiedObjectives } from '../hooks/useProgress'
import { allObjectives, caseStudiesFor, caseStudyQuestions, labs, lessonForObjective, mockExam, mockExamNumbers, questionsFor } from './curriculum'
import type { ExamSlug, Question } from './types'

/**
 * Recommended readiness criteria from the AZ-104 upgrade brief. They are study targets, not a prediction of the
 * official result: a learner who meets them has evidence across theory, practice and unseen questions.
 */
export const TARGETS = {
  domainMastery: 80,
  labPassRate: 90,
  mockScore: 85,
  mocksNeeded: 3,
  caseStudyScore: 75,
  caseStudiesShare: 80,
  configScore: 80,
  configMinAnswered: 20,
}

export interface Remedy { label: string; to: string }
export interface Criterion {
  id: 'studied' | 'domains' | 'labs' | 'mocks' | 'cases' | 'config'
  label: string
  met: boolean
  /** False when the exam has nothing to measure this with (for example no sandbox labs yet); it then doesn't count. */
  applies: boolean
  /** Short result, for example "2 of 3 mock exams at 85% or more". */
  status: string
  detail: string[]
  remedies: Remedy[]
}

const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0)

/** True when a question asks the learner to read or write CLI, PowerShell, ARM, Bicep or KQL. */
export function isConfigQuestion(q: Question): boolean {
  return q.type === 'command' || !!q.code
}

export function readiness(exam: ExamSlug, data: ProgressData, rows: AttemptSummary[]): { criteria: Criterion[]; ready: boolean } {
  const by = new Map(rows.map((r) => [r.questionId, r]))
  const objectives = allObjectives(exam)
  const studied = studiedObjectives(data, exam)
  const notStudied = objectives.filter((o) => !studied.has(o.id))

  const domains = domainMastery(data, exam)
  const weakDomains = domains.filter((d) => d.mastery === null || d.mastery < TARGETS.domainMastery || d.assessed < Math.ceil(d.total / 2))

  const examLabs = labs.filter((l) => l.exam === exam)
  const labPassed = examLabs.filter((l) => by.get(`lab:${l.id}`)?.latestCorrect)
  const labRate = pct(labPassed.length, examLabs.length)

  const mocks = mockExamNumbers(exam).map((n) => {
    const qs = mockExam(exam, n)
    const taken = qs.filter((q) => by.get(q.id)?.firstMode === 'mock')
    const score = pct(qs.filter((q) => by.get(q.id)?.firstMode === 'mock' && by.get(q.id)?.firstCorrect).length, qs.length)
    return { n, taken: taken.length >= Math.ceil(qs.length * 0.8), score }
  })
  const mocksPassed = mocks.filter((m) => m.taken && m.score >= TARGETS.mockScore)

  const cases = caseStudiesFor(exam).map((c) => {
    const qs = caseStudyQuestions(c.id)
    const done = qs.every((q) => by.has(q.id))
    const score = pct(qs.filter((q) => by.get(q.id)?.latestCorrect).length, qs.length)
    return { c, done, score, passed: done && score >= TARGETS.caseStudyScore }
  })
  const casesPassed = cases.filter((x) => x.passed)

  const config = questionsFor(exam).filter(isConfigQuestion)
  const configAnswered = config.filter((q) => by.has(q.id))
  const configScore = pct(configAnswered.filter((q) => by.get(q.id)?.latestCorrect).length, configAnswered.length)

  const lessonLink = (objectiveId: string): Remedy | null => {
    const l = lessonForObjective(objectiveId)
    return l ? { label: l.title, to: `/lesson/${l.id}` } : null
  }

  const criteria: Criterion[] = [
    {
      id: 'studied', applies: true, label: 'All official objectives studied', met: notStudied.length === 0,
      status: `${objectives.length - notStudied.length} of ${objectives.length} objectives`,
      detail: notStudied.slice(0, 6).map((o) => `${o.id} ${o.text}`),
      remedies: [...new Map(notStudied.map((o) => lessonLink(o.id)).filter((x): x is Remedy => !!x).map((r) => [r.to, r])).values()].slice(0, 5),
    },
    {
      id: 'domains', applies: true, label: `At least ${TARGETS.domainMastery}% mastery in every domain`, met: weakDomains.length === 0,
      status: domains.map((d) => `${d.mastery ?? '–'}%`).join(' · '),
      detail: weakDomains.map((d) => `${d.name}: ${d.mastery === null ? 'no evidence yet' : `${d.mastery}%`} (${d.assessed} of ${d.total} objectives assessed)`),
      remedies: weakDomains.map((d) => ({ label: `Practise ${d.name}`, to: `/practice?exam=${exam}&mode=domain&scope=${d.id}` })),
    },
    {
      id: 'labs', applies: examLabs.length > 0, label: `At least ${TARGETS.labPassRate}% of independent labs passed`, met: examLabs.length > 0 && labRate >= TARGETS.labPassRate,
      status: examLabs.length ? `${labPassed.length} of ${examLabs.length} labs passed (${labRate}%)` : 'No sandbox labs for this exam yet',
      detail: ['Counts challenge, troubleshooting and exam mode only. Guided mode is practice and is not counted.'],
      remedies: examLabs.filter((l) => !labPassed.includes(l)).slice(0, 5).map((l) => ({ label: l.title, to: `/sandbox/lab/${l.id}` })),
    },
    {
      id: 'mocks', applies: mocks.length > 0, label: `At least ${TARGETS.mockScore}% in ${TARGETS.mocksNeeded} different unseen mock exams`, met: mocksPassed.length >= TARGETS.mocksNeeded,
      status: `${mocksPassed.length} of ${TARGETS.mocksNeeded} passed`,
      detail: [
        ...mocks.map((m) => `Mock exam ${m.n}: ${m.taken ? `${m.score}% on the first try` : 'not taken yet'}`),
        'Only your first try counts, because a retake is no longer unseen.',
      ],
      remedies: mocks.filter((m) => !m.taken).slice(0, 1).map((m) => ({ label: `Take mock exam ${m.n}`, to: `/practice?exam=${exam}&mode=exam&scope=${m.n}` })),
    },
    {
      id: 'cases', applies: cases.length > 0, label: `${TARGETS.caseStudiesShare}% of case studies completed at ${TARGETS.caseStudyScore}% or more`, met: cases.length > 0 && pct(casesPassed.length, cases.length) >= TARGETS.caseStudiesShare,
      status: `${casesPassed.length} of ${cases.length} case studies`,
      detail: cases.filter((x) => x.done && !x.passed).map((x) => `${x.c.title}: ${x.score}%`),
      remedies: cases.filter((x) => !x.passed).slice(0, 4).map((x) => ({ label: x.c.title, to: `/practice?exam=${exam}&mode=case&scope=${x.c.id}` })),
    },
    {
      id: 'config', applies: config.length >= TARGETS.configMinAnswered, label: `Read CLI, PowerShell, ARM and Bicep: at least ${TARGETS.configScore}%`, met: configAnswered.length >= TARGETS.configMinAnswered && configScore >= TARGETS.configScore,
      status: configAnswered.length ? `${configScore}% over ${configAnswered.length} of ${config.length} questions` : `0 of ${config.length} answered`,
      detail: configAnswered.length < TARGETS.configMinAnswered ? [`Answer at least ${TARGETS.configMinAnswered} code and command questions to get a reliable result.`] : [],
      remedies: [...new Map(config.filter((q) => by.has(q.id) && !by.get(q.id)!.latestCorrect).map((q) => lessonLink(q.objectiveId)).filter((x): x is Remedy => !!x).map((r) => [r.to, r])).values()].slice(0, 4),
    },
  ]
  return { criteria, ready: criteria.filter((c) => c.applies).every((c) => c.met) }
}
