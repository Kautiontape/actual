// ktn: one person on the Christmas list (docs/ktn/christmas.md).
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import {
  SvgCheckmark,
  SvgCheveronDown,
  SvgCheveronRight,
} from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { FinancialText } from '#components/FinancialText';
import { useFormat } from '#hooks/useFormat';

import { LeftAmount } from './LeftAmount';
import { quietText } from './listText';
import { PersonDetail } from './PersonDetail';
import { StatusChip } from './StatusChip';
import { statusLabel } from './statusLabel';
import type { PersonView } from './useChristmas';

type PersonRowProps = {
  person: PersonView;
  isOpen: boolean;
  onToggle: () => void;
  year: number;
  names: ReadonlyMap<string, string>;
  me: string | undefined;
  // Present on this device owner's own card while they peek at it.
  onWrap?: () => void;
};

export function PersonRow({
  person,
  isOpen,
  onToggle,
  year,
  names,
  me,
  onWrap,
}: PersonRowProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();

  const { summary } = person;
  const Chevron = isOpen ? SvgCheveronDown : SvgCheveronRight;

  let line: string;
  if (summary.ideaCount > 0) {
    line =
      summary.ideaCount === 1
        ? t('1 idea')
        : t('{{count}} ideas', { count: summary.ideaCount });
    if (summary.boughtCount > 0) {
      line += ' · ' + t('{{count}} bought', { count: summary.boughtCount });
    }
  } else if (person.spent > 0) {
    line = t('Purchases, no ideas listed');
  } else {
    line = t('No ideas yet');
  }
  // The phone row has no room for the chip, so the status is said in words
  // here rather than left to the color of the ring.
  if (isNarrowWidth && summary.ideaCount > 0) {
    line = statusLabel(summary.status, t) + ' · ' + line;
  }

  // Once someone is done, ideas that were never bought no longer matter.
  const isPlanOver =
    !person.isDone && summary.planned > 0 && summary.afterPlanned < 0;

  // The bar is filled solid for what the budget has seen and lighter for what
  // is ticked as bought but not there yet.
  const share = (amount: number) =>
    summary.budget > 0
      ? Math.min(100, Math.max(0, (amount / summary.budget) * 100))
      : 0;
  const spentShare = share(person.spent);
  const pendingShare = Math.max(0, share(summary.committed) - spentShare);

  const budgetFormat = person.isEstimate
    ? 'financial-no-decimals'
    : 'financial';

  // A finished person is summed up by what was spent; anyone else by what is
  // left to spend.
  let amount: ReactNode;
  let amountNote: ReactNode;
  if (person.isDone && summary.remaining >= 0) {
    amount = (
      <FinancialText style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
        {t('{{amount}} spent', {
          amount: format(summary.committed, 'financial'),
        })}
      </FinancialText>
    );
    amountNote =
      summary.remaining > 0
        ? t('{{amount}} left over', {
            amount: format(summary.remaining, budgetFormat),
          })
        : t('of {{amount}}', { amount: format(summary.budget, budgetFormat) });
  } else {
    amount = (
      <LeftAmount left={summary.remaining} isEstimate={person.isEstimate} />
    );
    amountNote = t('of {{amount}}', {
      amount: format(summary.budget, budgetFormat),
    });
  }

  return (
    <View style={{ borderTop: `1px solid ${theme.tableBorder}` }}>
      <Button
        variant="bare"
        bounce={false}
        aria-expanded={isOpen}
        onPress={onToggle}
        style={{
          width: '100%',
          justifyContent: 'flex-start',
          textAlign: 'left',
          gap: 12,
          borderRadius: 0,
          padding: isNarrowWidth ? '10px 12px' : '10px 14px',
          minHeight: 44,
          color: theme.tableText,
          // The list clips its corners, so the focus ring is drawn inside.
          outlineOffset: -2,
        }}
      >
        <View
          aria-hidden
          style={{
            width: 18,
            height: 18,
            flexShrink: 0,
            borderRadius: '50%',
            alignItems: 'center',
            justifyContent: 'center',
            color: theme.tableBackground,
            border: `2px solid ${
              person.isDone
                ? theme.noticeText
                : summary.status === 'started'
                  ? theme.warningBorder
                  : theme.tableBorder
            }`,
            backgroundColor: person.isDone ? theme.noticeText : 'transparent',
          }}
        >
          {person.isDone && <SvgCheckmark width={9} height={9} />}
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={{
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {person.name}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: quietText,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {line}
            {!isNarrowWidth && summary.pending > 0 && (
              <>
                {' · '}
                {t('{{amount}} not in the budget yet', {
                  amount: format(summary.pending, 'financial'),
                })}
              </>
            )}
            {isPlanOver && (
              <Text style={{ color: theme.errorText }}>
                {' · '}
                {t('ideas cost {{amount}} more than is left', {
                  amount: format(-summary.afterPlanned, 'financial'),
                })}
              </Text>
            )}
          </Text>
        </View>

        {!isNarrowWidth && <StatusChip status={summary.status} />}

        <View
          style={{
            alignItems: 'flex-end',
            flexShrink: 0,
            width: isNarrowWidth ? undefined : 170,
          }}
        >
          {amount}
          <FinancialText style={{ fontSize: 12, color: quietText }}>
            {amountNote}
          </FinancialText>
          {!isNarrowWidth && (
            <View
              aria-hidden
              style={{
                width: '100%',
                height: 4,
                marginTop: 4,
                borderRadius: 2,
                overflow: 'hidden',
                flexDirection: 'row',
                backgroundColor: theme.tableBorder,
              }}
            >
              <View
                style={{
                  width: `${spentShare}%`,
                  height: '100%',
                  backgroundColor: quietText,
                }}
              />
              <View
                style={{
                  width: `${pendingShare}%`,
                  height: '100%',
                  backgroundColor: quietText,
                  opacity: 0.45,
                }}
              />
            </View>
          )}
        </View>

        <Chevron
          aria-hidden
          width={12}
          height={12}
          style={{ flexShrink: 0, color: quietText }}
        />
      </Button>

      {isOpen && (
        <PersonDetail
          person={person}
          year={year}
          names={names}
          me={me}
          onWrap={onWrap}
        />
      )}
    </View>
  );
}
