// ktn: Christmas Shopping page (docs/ktn/christmas.md).

export type GiftIdeaEntity = {
  id: string;
  // The person this idea is for: a category id.
  category: string;
  title: string;
  url: string | null;
  note: string | null;
  // Estimated cost, in cents.
  amount: number | null;
  // The season it was bought for; null while it is still only an idea.
  bought_year: number | null;
  // Actual cost in cents, typed by hand, when no purchase is linked.
  paid: number | null;
  transaction_id: string | null;
  // Category id of the person who added it, from that device's setting.
  added_by: string | null;
  created_at: string | null;
  tombstone?: boolean;
};

export type GiftPersonEntity = {
  // A category id.
  id: string;
  // 1 = include (for categories outside the Christmas group), 0 = leave out,
  // null = default (in the group and not hidden).
  included: number | null;
  // The season this person was marked done; done only while it equals the
  // current season, so it resets itself each year.
  done_year: number | null;
  tombstone?: boolean;
};

export type ChristmasBudgetMonth = {
  month: string;
  budgeted: number;
  balance: number;
};
