export interface NodeRef {
  id: string;
  kind: 'work' | 'composer' | 'raga' | 'tala' | 'place' | 'deity' | 'cycle' | 'tag' | 'keyword';
  matchedBy?: string;
  slug?: string;
  name: string;
  context?: string;
  form?: string;
}
export interface Work {
  id: string;
  title: string;
  form: string;
  composer: NodeRef;
  ragas: NodeRef[];
  tala?: NodeRef;
  place?: NodeRef;
  deity?: NodeRef;
  status: string;
  outcome?: string;
  clues: string[];
}
export interface Graph {
  focus: NodeRef;
  total: number;
  limited?: boolean;
  semantics?: NodeRef[];
  edges: { node: NodeRef; relation: string; position?: number; music?: NodeRef[] }[];
}
export interface Queue {
  items: Work[];
  counts: Record<string, number>;
  total: number;
}
export interface Anchor {
  anchor: string;
  label: string;
  url?: string;
  content?: string;
  fingerprint: string;
}
export interface Decision {
  requestId: string;
  version: string;
  action: string;
  reason: string;
  target?: string;
  clue?: string;
  reverses?: string;
  anchor?: string;
  locator?: string;
  excerpt?: string;
}
export interface Detail {
  work: Work;
  version: string;
  evidence: Anchor[];
  deities: NodeRef[];
  history: {
    id: string;
    action: string;
    actor: string;
    date: string;
    reason: string;
    before?: string;
    after?: string;
    candidate?: string;
    clue?: string;
    anchor?: string;
    locator?: string;
    excerpt?: string;
    reverses?: string;
  }[];
}
