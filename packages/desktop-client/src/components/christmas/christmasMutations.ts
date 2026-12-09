// ktn: writes for the Christmas Shopping page (docs/ktn/christmas.md).
import { send } from '@actual-app/core/platform/client/connection';
import type {
  GiftIdeaEntity,
  GiftPersonEntity,
} from '@actual-app/core/types/models';

export type IdeaDraft = {
  title: string;
  url: string | null;
  note: string | null;
  amount: number | null;
};

export function createIdea(
  input: IdeaDraft &
    Pick<GiftIdeaEntity, 'category' | 'added_by'> &
    Partial<Pick<GiftIdeaEntity, 'bought_year' | 'transaction_id'>>,
) {
  return send('christmas/idea-create', input);
}

export function updateIdea(
  input: Pick<GiftIdeaEntity, 'id'> &
    Partial<
      Pick<
        GiftIdeaEntity,
        | 'title'
        | 'url'
        | 'note'
        | 'amount'
        | 'bought_year'
        | 'paid'
        | 'transaction_id'
      >
    >,
) {
  return send('christmas/idea-update', input);
}

// Say which purchase an idea was. It becomes bought for that season; the cost
// typed by hand, if any, is kept in case the match is undone later.
export function matchIdea(
  id: GiftIdeaEntity['id'],
  transactionId: string,
  year: number,
) {
  return updateIdea({ id, bought_year: year, transaction_id: transactionId });
}

export function unmatchIdea(id: GiftIdeaEntity['id']) {
  return updateIdea({ id, transaction_id: null });
}

export function setIdeaBought(idea: GiftIdeaEntity, year: number | null) {
  return updateIdea({
    id: idea.id,
    bought_year: year,
    paid: year == null ? null : idea.amount,
    ...(year == null ? { transaction_id: null } : null),
  });
}

export function deleteIdea(id: GiftIdeaEntity['id']) {
  return send('christmas/idea-delete', id);
}

export function setPersonDone(id: GiftPersonEntity['id'], year: number | null) {
  return send('christmas/person-save', { id, done_year: year });
}

// 1 = include a category from outside the group, 0 = leave one out,
// null = back to the default.
export function setPersonIncluded(
  id: GiftPersonEntity['id'],
  included: 0 | 1 | null,
) {
  return send('christmas/person-save', { id, included });
}
