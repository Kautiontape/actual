// ktn: this season's purchases for one person that no idea is matched to yet,
// straight from the budget (docs/ktn/christmas.md).
import { Trans } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import type { GiftIdeaEntity } from '@actual-app/core/types/models';

import { quietText } from './listText';
import { PurchaseRow } from './PurchaseRow';
import type { Purchase } from './useChristmas';

type PurchaseListProps = {
  // Purchases no idea is matched to.
  purchases: readonly Purchase[];
  // How many purchases the person has in all, matched or not.
  totalCount: number;
  // Ideas that have no purchase of their own yet.
  candidates: readonly GiftIdeaEntity[];
  onMatch: (idea: GiftIdeaEntity, purchase: Purchase) => void;
  onName: (title: string, purchase: Purchase) => Promise<unknown>;
};

export function PurchaseList({
  purchases,
  totalCount,
  candidates,
  onMatch,
  onName,
}: PurchaseListProps) {
  if (purchases.length === 0) {
    return (
      <Text style={{ fontSize: 13, color: quietText, padding: '6px 0' }}>
        {totalCount === 0 ? (
          <Trans>Nothing bought from this category yet.</Trans>
        ) : (
          <Trans>Every purchase is matched to an idea above.</Trans>
        )}
      </Text>
    );
  }

  return (
    <View>
      {purchases.map(purchase => (
        <PurchaseRow
          key={purchase.id}
          purchase={purchase}
          candidates={candidates}
          onPickIdea={idea => onMatch(idea, purchase)}
          onName={title => onName(title, purchase)}
        />
      ))}
    </View>
  );
}
