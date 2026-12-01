/**
 * Exam-style challenge rounds for the hand-built simulators. Each round describes a configuration and asks the
 * learner to predict the result. The answer and the explanation are COMPUTED by the simulator's own engine
 * (never typed by hand), so a challenge can't disagree with what the simulation shows.
 */
export interface SimChallenge {
  id: string
  /** 'predict': what happens with this setup; 'fix': which single change makes it work. */
  kind: 'predict' | 'fix'
  /** The configuration, one fact per line. */
  setup: string[]
  question: string
  options: Array<{ id: string; label: string }>
  /** Id of the correct option, computed by the engine. */
  answer: () => string
  /** Why, in plain words, based on the engine's own reasoning. */
  explain: () => string
}
