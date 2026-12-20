// ktn: the card of this device's owner, kept closed so the page does not
// spoil their own gifts (docs/ktn/christmas.md). An honor system: the register
// and the budget still show those transactions.
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgGift } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { LeftAmount } from './LeftAmount';
import { quietText } from './listText';
import type { PersonView } from './useChristmas';

type WrappedCardProps = {
  person: PersonView;
  onPeek: () => void;
};

export function WrappedCard({ person, onPeek }: WrappedCardProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();

  const count = person.purchases.length;
  const purchases =
    count === 0
      ? t('nothing bought yet')
      : count === 1
        ? t('1 purchase')
        : t('{{count}} purchases', { count });

  return (
    <View
      style={{
        borderTop: `1px solid ${theme.tableBorder}`,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        padding: isNarrowWidth ? '10px 12px' : '10px 14px',
        minHeight: 44,
      }}
    >
      <SvgGift
        aria-hidden
        width={16}
        height={16}
        style={{ flexShrink: 0, color: quietText }}
      />
      <View style={{ flex: 1, minWidth: 160 }}>
        <Text style={{ fontWeight: 600 }}>{person.name}</Text>
        <Text style={{ fontSize: 12, color: quietText }}>
          {t('This one is yours, so it stays wrapped')}
          {' · '}
          {purchases}
          {' · '}
          {person.isDone ? t('done') : t('not done yet')}
        </Text>
      </View>
      <LeftAmount
        left={person.summary.remaining}
        isEstimate={person.isEstimate}
      />
      <Button
        onPress={onPeek}
        style={{ minHeight: isNarrowWidth ? 40 : undefined }}
      >
        <Trans>Peek anyway</Trans>
      </Button>
    </View>
  );
}
