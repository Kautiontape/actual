// ktn: the opened card of one person (docs/ktn/christmas.md).
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgAdd } from '@actual-app/components/icons/v1';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { ideaCost } from '@actual-app/core/shared/christmas';

import { FinancialText } from '#components/FinancialText';
import { useFormat } from '#hooks/useFormat';

import { createIdea, matchIdea, setPersonDone } from './christmasMutations';
import { IdeaForm } from './IdeaForm';
import { IdeaRow } from './IdeaRow';
import { quietText } from './listText';
import { PurchaseList } from './PurchaseList';
import type { PersonView } from './useChristmas';

type PersonDetailProps = {
  person: PersonView;
  year: number;
  // Display names by category id.
  names: ReadonlyMap<string, string>;
  // The category id of this device's owner, recorded on new ideas.
  me: string | undefined;
  // Present on this device owner's own card while they peek at it.
  onWrap?: () => void;
};

export function PersonDetail({
  person,
  year,
  names,
  me,
  onWrap,
}: PersonDetailProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();
  const [isAdding, setIsAdding] = useState(false);

  const touchHeight = isNarrowWidth ? 40 : undefined;

  const heading = (text: string): ReactNode => (
    <Text
      style={{
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: 0.3,
        color: quietText,
        textTransform: 'uppercase',
        marginTop: 16,
        marginBottom: 2,
      }}
    >
      {text}
    </Text>
  );

  const { planned, afterPlanned, pending } = person.summary;
  const { matches } = person;
  const hasMatches = matches.byPurchase.size > 0;
  // A ticked idea is counted at its own cost while a purchase nobody has
  // named sits on the card: the two may be the same gift.
  const mayCountTwice = pending > 0 && matches.unmatched.length > 0;
  // Ticked with neither a purchase nor a cost: nothing to count it at.
  const hasBoughtWithoutCost = person.ideas.some(
    idea =>
      idea.bought_year != null &&
      !matches.byIdea.has(idea.id) &&
      ideaCost(idea, undefined) == null,
  );

  let outlook: ReactNode = null;
  if (person.isDone) {
    // Ideas that were never bought no longer matter once someone is done.
    outlook = null;
  } else if (planned > 0 && afterPlanned < 0) {
    outlook = (
      <FinancialText style={{ fontSize: 13, color: theme.errorText }}>
        {t('The ideas not bought yet cost {{amount}} more than is left.', {
          amount: format(-afterPlanned, 'financial'),
        })}
      </FinancialText>
    );
  } else if (planned > 0) {
    outlook = (
      <FinancialText style={{ fontSize: 13 }}>
        {t('If you buy the rest: {{amount}} left', {
          amount: format(afterPlanned, 'financial'),
        })}
      </FinancialText>
    );
  }

  return (
    <View
      style={{
        padding: isNarrowWidth ? '12px 12px 14px' : '12px 14px 16px 44px',
        borderTop: `1px solid ${theme.tableBorder}`,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px 16px',
        }}
      >
        <View style={{ flex: '1 1 240px', gap: 2 }}>
          {outlook}
          {pending > 0 && (
            <FinancialText style={{ fontSize: 13 }}>
              {t(
                '{{amount}} is ticked as bought and not in the budget yet. It is counted as spent.',
                { amount: format(pending, 'financial') },
              )}
            </FinancialText>
          )}
          {person.isEstimate && (
            <FinancialText style={{ fontSize: 13, color: quietText }}>
              {t(
                '{{saved}} saved so far. The rest is an estimate of what the coming months will add.',
                { saved: format(person.savedNow, 'financial') },
              )}
            </FinancialText>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexShrink: 0 }}>
          {onWrap && (
            <Button onPress={onWrap} style={{ minHeight: touchHeight }}>
              <Trans>Wrap it again</Trans>
            </Button>
          )}
          <Button
            variant={person.isDone ? 'normal' : 'primary'}
            onPress={() =>
              void setPersonDone(person.id, person.isDone ? null : year)
            }
            style={{ minHeight: touchHeight }}
          >
            {person.isDone
              ? t('Reopen')
              : t('Mark {{name}} done', { name: person.name })}
          </Button>
        </View>
      </View>

      {heading(t('Ideas'))}
      {person.ideas.length === 0 && !isAdding && (
        <Text style={{ fontSize: 13, color: quietText, padding: '6px 0' }}>
          <Trans>No ideas yet.</Trans>
        </Text>
      )}
      {person.ideas.map(idea => (
        <IdeaRow
          key={idea.id}
          idea={idea}
          year={year}
          addedBy={idea.added_by ? (names.get(idea.added_by) ?? null) : null}
          purchases={person.purchases}
          matches={person.matches}
        />
      ))}

      {isAdding ? (
        <View style={{ marginTop: 10 }}>
          <IdeaForm
            amountLabel={t('About')}
            submitLabel={t('Add idea')}
            shouldFocus
            onCancel={() => setIsAdding(false)}
            onSubmit={draft =>
              createIdea({
                ...draft,
                category: person.id,
                added_by: me ?? null,
              })
            }
          />
        </View>
      ) : (
        <Button
          onPress={() => setIsAdding(true)}
          style={{
            alignSelf: 'flex-start',
            marginTop: 8,
            minHeight: touchHeight,
          }}
        >
          <SvgAdd
            aria-hidden
            width={10}
            height={10}
            style={{ marginRight: 6 }}
          />
          <Trans>Add an idea</Trans>
        </Button>
      )}

      {heading(
        hasMatches
          ? t('Other purchases from the budget this year')
          : t('Bought from the budget this year'),
      )}
      {mayCountTwice && (
        <Text style={{ fontSize: 13, color: quietText, padding: '4px 0' }}>
          <Trans>
            If one of these is for an idea already ticked as bought, match them
            so it is counted once.
          </Trans>
        </Text>
      )}
      <PurchaseList
        purchases={matches.unmatched}
        totalCount={person.purchases.length}
        candidates={person.ideas.filter(idea => !matches.byIdea.has(idea.id))}
        onMatch={(idea, purchase) => void matchIdea(idea.id, purchase.id, year)}
        onName={(title, purchase) =>
          createIdea({
            title,
            url: null,
            note: null,
            amount: null,
            category: person.id,
            added_by: me ?? null,
            bought_year: year,
            transaction_id: purchase.id,
          })
        }
      />
      {hasBoughtWithoutCost && (
        <Text style={{ fontSize: 12, color: quietText, marginTop: 6 }}>
          <Trans>
            A ticked idea with no cost on it does not change the money left. Use
            Edit to say what it cost.
          </Trans>
        </Text>
      )}
    </View>
  );
}
