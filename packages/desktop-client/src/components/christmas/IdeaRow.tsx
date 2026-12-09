// ktn: one gift idea on a person's card (docs/ktn/christmas.md).
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { ideaCost, linkHost } from '@actual-app/core/shared/christmas';
import type { PurchaseMatches } from '@actual-app/core/shared/christmas';
import type { GiftIdeaEntity } from '@actual-app/core/types/models';

import { Link } from '#components/common/Link';
import { FinancialText } from '#components/FinancialText';
import { Checkbox } from '#components/forms';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';

import {
  deleteIdea,
  matchIdea,
  setIdeaBought,
  unmatchIdea,
  updateIdea,
} from './christmasMutations';
import { IdeaForm } from './IdeaForm';
import { quietText } from './listText';
import { purchaseLabel } from './purchaseLabel';
import { PurchasePicker } from './PurchasePicker';
import type { Purchase } from './useChristmas';

type IdeaRowProps = {
  idea: GiftIdeaEntity;
  year: number;
  // Display name of whoever added it, when known.
  addedBy: string | null;
  // This person's purchases of the season, and which ideas they belong to.
  purchases: readonly Purchase[];
  matches: PurchaseMatches<Purchase>;
};

export function IdeaRow({
  idea,
  year,
  addedBy,
  purchases,
  matches,
}: IdeaRowProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();
  const locale = useLocale();
  const [isEditing, setIsEditing] = useState(false);
  const [isPicking, setIsPicking] = useState(false);

  const isBought = idea.bought_year != null;
  const match = matches.byIdea.get(idea.id);
  const cost = ideaCost(idea, match);
  // A purchase this idea has to itself settles the cost; nothing to type.
  const isCostFromPurchase = match != null && !match.isShared;
  const host = linkHost(idea.url);
  // On a phone the tick and Edit are pressed with a thumb in a shop aisle.
  const touchSize = isNarrowWidth ? 40 : 28;
  const touchHeight = isNarrowWidth ? 40 : undefined;

  if (isEditing) {
    return (
      <View
        style={{
          gap: 8,
          padding: '10px 0',
          borderBottom: `1px solid ${theme.tableBorder}`,
        }}
      >
        <IdeaForm
          initial={{
            title: idea.title,
            url: idea.url,
            note: idea.note,
            amount: cost,
          }}
          amountLabel={isBought ? t('Paid') : t('About')}
          isAmountLocked={isCostFromPurchase}
          submitLabel={t('Save')}
          shouldFocus
          onCancel={() => setIsEditing(false)}
          onDelete={() => void deleteIdea(idea.id)}
          onSubmit={async draft => {
            await updateIdea({
              id: idea.id,
              title: draft.title,
              url: draft.url,
              note: draft.note,
              ...(isCostFromPurchase
                ? null
                : isBought
                  ? { paid: draft.amount }
                  : { amount: draft.amount }),
            });
            setIsEditing(false);
          }}
        />
        {match && (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <FinancialText style={{ fontSize: 13, color: quietText }}>
              {t('Matched to {{purchase}}, {{amount}}', {
                purchase: purchaseLabel(match.purchase, locale, t),
                amount: format(-match.purchase.amount, 'financial'),
              })}
            </FinancialText>
            <Button
              onPress={() => {
                // The form was showing the purchase's amount, so it closes
                // rather than keep a cost that no longer applies.
                void unmatchIdea(idea.id);
                setIsEditing(false);
              }}
              style={{ minHeight: touchHeight }}
            >
              <Trans>Unmatch</Trans>
            </Button>
          </View>
        )}
      </View>
    );
  }

  let boughtNote: string | null = null;
  if (isCostFromPurchase) {
    boughtNote = t('paid');
  } else if (match) {
    boughtNote = t('part of {{amount}}', {
      amount: format(-match.purchase.amount, 'financial'),
    });
  } else if (isBought) {
    boughtNote = t('bought');
  }

  const details = [
    match ? purchaseLabel(match.purchase, locale, t) : null,
    idea.note,
    addedBy ? t('added by {{name}}', { name: addedBy }) : null,
  ].filter(Boolean);

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          padding: '4px 0',
          minHeight: 40,
          borderBottom: isPicking
            ? undefined
            : `1px solid ${theme.tableBorder}`,
        }}
      >
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            width: touchSize,
            height: touchSize,
            marginLeft: isNarrowWidth ? -8 : -6,
            cursor: 'pointer',
          }}
        >
          <Checkbox
            aria-label={t('Bought: {{title}}', { title: idea.title })}
            checked={isBought}
            style={{ margin: 0 }}
            onChange={() => {
              void setIdeaBought(idea, isBought ? null : year);
              // Ticking is the moment to say which purchase it was, when
              // there is one waiting to be named.
              setIsPicking(!isBought && matches.unmatched.length > 0);
            }}
          />
        </label>

        <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
          <Text
            style={{
              color: isBought ? quietText : theme.pageText,
              overflowWrap: 'anywhere',
            }}
          >
            {idea.title}
          </Text>
          {(host || idea.url || details.length > 0) && (
            <Text
              style={{
                fontSize: 12,
                color: quietText,
                overflowWrap: 'anywhere',
              }}
            >
              {host ? (
                <Link
                  variant="external"
                  linkColor="muted"
                  to={idea.url ?? undefined}
                >
                  {host}
                </Link>
              ) : (
                idea.url
              )}
              {(host || idea.url) && details.length > 0 ? ' · ' : null}
              {details.join(' · ')}
            </Text>
          )}
          {isBought && !match && purchases.length > 0 && !isPicking && (
            <Button
              variant="bare"
              onPress={() => setIsPicking(true)}
              style={{
                marginLeft: -5,
                minHeight: touchHeight,
                color: quietText,
                textDecoration: 'underline',
              }}
            >
              <Trans>Match a purchase</Trans>
            </Button>
          )}
        </View>

        <View style={{ alignItems: 'flex-end', flexShrink: 0 }}>
          {cost != null && (
            <FinancialText>
              {isBought
                ? format(cost, 'financial')
                : t('about {{amount}}', { amount: format(cost, 'financial') })}
            </FinancialText>
          )}
          {boughtNote && (
            <FinancialText style={{ fontSize: 12, color: quietText }}>
              {boughtNote}
            </FinancialText>
          )}
        </View>

        <Button
          variant="bare"
          aria-label={t('Edit {{title}}', { title: idea.title })}
          onPress={() => {
            setIsPicking(false);
            setIsEditing(true);
          }}
          style={{
            flexShrink: 0,
            minWidth: touchSize,
            minHeight: touchSize,
            marginRight: -6,
          }}
        >
          <Trans>Edit</Trans>
        </Button>
      </View>

      {isPicking && (
        <PurchasePicker
          ideaTitle={idea.title}
          purchases={purchases}
          matches={matches}
          onPick={purchase => {
            void matchIdea(idea.id, purchase.id, year);
            setIsPicking(false);
          }}
          onClose={() => setIsPicking(false)}
        />
      )}
    </>
  );
}
