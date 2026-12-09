// ktn: choose which purchase a bought idea was (docs/ktn/christmas.md).
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import type { PurchaseMatches } from '@actual-app/core/shared/christmas';

import { FinancialText } from '#components/FinancialText';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';

import { quietText } from './listText';
import { purchaseLabel } from './purchaseLabel';
import type { Purchase } from './useChristmas';

type PurchasePickerProps = {
  ideaTitle: string;
  purchases: readonly Purchase[];
  matches: PurchaseMatches<Purchase>;
  onPick: (purchase: Purchase) => void;
  onClose: () => void;
};

export function PurchasePicker({
  ideaTitle,
  purchases,
  matches,
  onPick,
  onClose,
}: PurchasePickerProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();
  const locale = useLocale();

  // Purchases nobody has named yet are the likely answer, so they come first.
  const ordered = [
    ...matches.unmatched,
    ...purchases.filter(p => matches.byPurchase.has(p.id)),
  ];

  return (
    <View
      role="group"
      aria-label={t('Which purchase was {{title}}?', { title: ideaTitle })}
      style={{
        gap: 6,
        padding: '8px 0 10px',
        borderBottom: `1px solid ${theme.tableBorder}`,
      }}
    >
      <Text style={{ fontSize: 13 }}>
        <Trans>Which purchase was it?</Trans>
      </Text>
      {ordered.map((purchase, index) => {
        const others = matches.byPurchase.get(purchase.id) ?? [];
        return (
          <Button
            key={purchase.id}
            autoFocus={index === 0}
            onPress={() => onPick(purchase)}
            style={{
              justifyContent: 'space-between',
              gap: 12,
              textAlign: 'left',
              minHeight: isNarrowWidth ? 40 : undefined,
            }}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ overflowWrap: 'anywhere' }}>
                {purchaseLabel(purchase, locale, t)}
                {purchase.notes ? ` · ${purchase.notes}` : null}
              </Text>
              {others.length > 0 && (
                <Text style={{ fontSize: 12, color: quietText }}>
                  {t('also: {{titles}}', {
                    titles: others.map(idea => idea.title).join(', '),
                  })}
                </Text>
              )}
            </View>
            <FinancialText style={{ flexShrink: 0 }}>
              {format(-purchase.amount, 'financial')}
            </FinancialText>
          </Button>
        );
      })}
      <Button
        variant="bare"
        onPress={onClose}
        style={{
          alignSelf: 'flex-end',
          minHeight: isNarrowWidth ? 40 : undefined,
        }}
      >
        <Trans>Not in the budget yet</Trans>
      </Button>
    </View>
  );
}
