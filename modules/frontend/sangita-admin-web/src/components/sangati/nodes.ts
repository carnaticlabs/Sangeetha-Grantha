import type { NodeRef } from '../../types/sangati';
export const kinds = {
  cycle: ['Collection', 'collections_bookmark'],
  tag: ['Tag', 'sell'],
  keyword: ['Keyword', 'label'],
  composer: ['Composer', 'person'],
  work: ['Work', 'library_music'],
  raga: ['Rāga', 'graphic_eq'],
  tala: ['Tāla', 'timer'],
  place: ['Place', 'location_on'],
  deity: ['Deity', 'local_florist'],
} as const;

export function nodeLabel(node: NodeRef) {
  if (node.kind === 'work' && node.form && node.form !== 'UNESTABLISHED') {
    return node.form[0] + node.form.slice(1).toLowerCase();
  }
  if (node.kind === 'keyword' && node.context) return 'Indexed · ' + node.context;
  if (node.kind === 'cycle') return 'Reviewed collection';
  return kinds[node.kind][0];
}
