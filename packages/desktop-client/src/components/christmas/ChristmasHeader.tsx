// ktn: the festive banner of the Christmas Shopping page (docs/ktn/christmas.md).
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgCheckmark } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import type { SeasonTotals } from '@actual-app/core/shared/christmas';

import { FinancialText } from '#components/FinancialText';
import { useFormat } from '#hooks/useFormat';

import { festive } from './festive';
import { HeaderStat } from './HeaderStat';

type ChristmasHeaderProps = {
  year: number;
  daysLeft: number;
  totals: SeasonTotals;
  spare: number;
  people: ReadonlyArray<{ id: string; name: string; isDone: boolean }>;
};

const LIGHT_COUNT = 18;

export function ChristmasHeader({
  year,
  daysLeft,
  totals,
  spare,
  people,
}: ChristmasHeaderProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();

  const toShop = totals.peopleCount - totals.doneCount;
  // The finish: everyone on the list is marked done. The banner settles into
  // one warm color and sums the season up instead of counting down.
  const isAllDone = totals.peopleCount > 0 && toShop === 0;
  const isOver = daysLeft < 0;
  const isSummingUp = isAllDone || isOver;

  const left = totals.isEstimate
    ? t('about {{amount}}', {
        amount: format(totals.left, 'financial-no-decimals'),
      })
    : format(totals.left, 'financial');

  const headlineStyle = {
    fontSize: isNarrowWidth ? 26 : 30,
    lineHeight: 1.2,
    fontWeight: 700,
  };

  let headline: ReactNode;
  if (isAllDone && !isOver) {
    headline = (
      <Text style={headlineStyle}>
        <Trans>All wrapped up</Trans>
      </Text>
    );
  } else if (daysLeft > 0) {
    headline = (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
        <FinancialText
          style={{
            fontSize: isNarrowWidth ? 36 : 44,
            lineHeight: 1,
            fontWeight: 700,
          }}
        >
          {daysLeft}
        </FinancialText>
        <Text style={{ fontSize: 15 }}>
          {daysLeft === 1 ? t('sleep to go') : t('sleeps to go')}
        </Text>
      </View>
    );
  } else {
    headline = (
      <Text style={headlineStyle}>
        {daysLeft === 0 ? t('Merry Christmas!') : t("That's a wrap")}
      </Text>
    );
  }

  let status: string;
  if (isAllDone) {
    if (daysLeft > 1) {
      status = t('Everyone is done, with {{count}} sleeps to spare', {
        count: daysLeft,
      });
    } else if (daysLeft === 1) {
      status = t('Everyone is done, with a sleep to spare');
    } else {
      status = t('Everyone is done');
    }
  } else if (isOver) {
    status =
      toShop === 1
        ? t('1 person was not marked done')
        : t('{{count}} people were not marked done', { count: toShop });
  } else {
    status =
      toShop === 1
        ? t('1 person still to shop for')
        : t('{{count}} people still to shop for', { count: toShop });
  }

  return (
    <View
      style={{
        position: 'relative',
        flexShrink: 0,
        backgroundColor: festive.pine,
        color: festive.onPine,
        borderRadius: 6,
        padding: isNarrowWidth ? '28px 14px 14px' : '30px 20px 18px',
        gap: 14,
      }}
    >
      <View
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 8,
          height: 12,
          flexDirection: 'row',
          justifyContent: 'space-around',
          borderTop: `1px solid ${festive.wire}`,
        }}
      >
        {Array.from({ length: LIGHT_COUNT }, (_, i) => (
          <View
            key={i}
            style={{
              width: 8,
              height: 10,
              marginTop: 2,
              borderRadius: '50% 50% 50% 50% / 40% 40% 60% 60%',
              backgroundColor: isAllDone
                ? festive.ornament
                : festive.lights[i % festive.lights.length],
            }}
          />
        ))}
      </View>

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '14px 28px',
        }}
      >
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 20, fontWeight: 700, letterSpacing: 0.3 }}>
            {t('Christmas {{year}}', { year })}
          </Text>
          {headline}
          <Text style={{ fontSize: 13, color: festive.onPineSubdued }}>
            {status}
          </Text>
        </View>

        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: '10px 26px' }}
        >
          {isSummingUp ? (
            <>
              <HeaderStat label={t('Spent in total')}>
                {format(totals.spent, 'financial')}
              </HeaderStat>
              <HeaderStat label={t('Left over')}>{left}</HeaderStat>
            </>
          ) : (
            <>
              <HeaderStat label={t('Left to spend')}>{left}</HeaderStat>
              <HeaderStat label={t('Spent so far')}>
                {format(totals.spent, 'financial')}
              </HeaderStat>
            </>
          )}
          {spare > 0 && (
            <HeaderStat label={t('Spare money')}>
              {format(spare, 'financial')}
            </HeaderStat>
          )}
        </View>
      </View>

      <View
        role="img"
        aria-label={t('{{done}} of {{total}} people done', {
          done: totals.doneCount,
          total: totals.peopleCount,
        })}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
      >
        {people.map(person => (
          <View
            key={person.id}
            title={person.name}
            style={{
              width: 16,
              height: 16,
              borderRadius: '50%',
              alignItems: 'center',
              justifyContent: 'center',
              color: festive.pine,
              border: `2px solid ${person.isDone ? festive.ornament : festive.ornamentEmpty}`,
              backgroundColor: person.isDone ? festive.ornament : 'transparent',
            }}
          >
            {person.isDone && <SvgCheckmark width={8} height={8} />}
          </View>
        ))}
      </View>
    </View>
  );
}
