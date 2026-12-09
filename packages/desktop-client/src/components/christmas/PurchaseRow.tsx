// ktn: one purchase no idea is matched to yet, with a way to say what it was
// (docs/ktn/christmas.md). The transaction itself is edited in the register.
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Input } from '@actual-app/components/input';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import type { GiftIdeaEntity } from '@actual-app/core/types/models';

import { FinancialText } from '#components/FinancialText';
import { useFormat } from '#hooks/useFormat';
import { useLocale } from '#hooks/useLocale';

import { quietText } from './listText';
import type { Purchase } from './useChristmas';

type PurchaseRowProps = {
  purchase: Purchase;
  // This person's ideas that have no purchase of their own yet.
  candidates: readonly GiftIdeaEntity[];
  onPickIdea: (idea: GiftIdeaEntity) => void;
  onName: (title: string) => Promise<unknown>;
};

export function PurchaseRow({
  purchase,
  candidates,
  onPickIdea,
  onName,
}: PurchaseRowProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();
  const locale = useLocale();
  const [isNaming, setIsNaming] = useState(false);
  // The note on the transaction usually already says what was bought, so it
  // is offered as the name and the button stops asking.
  const note = purchase.notes?.trim() ?? '';
  const [title, setTitle] = useState(note);
  const [error, setError] = useState<string | null>(null);

  const touchHeight = isNarrowWidth ? 40 : undefined;
  const amountText = format(-purchase.amount, 'financial');
  const payeeText = purchase.payee_name || t('No payee');

  async function save() {
    if (!title.trim()) {
      setError(t('Say what it was, or pick an idea above.'));
      return;
    }
    setError(null);
    try {
      await onName(title.trim());
      setIsNaming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <View style={{ borderBottom: `1px solid ${theme.tableBorder}` }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          padding: '4px 0',
          minHeight: 40,
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ overflowWrap: 'anywhere' }}>
            {purchase.payee_name || t('No payee')}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: quietText,
              overflowWrap: 'anywhere',
            }}
          >
            {monthUtils.format(purchase.date, 'MMM d', locale)}
            {purchase.notes ? ` · ${purchase.notes}` : null}
          </Text>
        </View>
        <FinancialText style={{ flexShrink: 0 }}>{amountText}</FinancialText>
        {!isNaming && (
          <Button
            aria-label={
              note
                ? t('Add the {{amount}} purchase at {{payee}} to the ideas', {
                    amount: amountText,
                    payee: payeeText,
                  })
                : t('What was the {{amount}} purchase at {{payee}}?', {
                    amount: amountText,
                    payee: payeeText,
                  })
            }
            onPress={() => {
              setTitle(note);
              setError(null);
              setIsNaming(true);
            }}
            style={{ flexShrink: 0, minHeight: touchHeight }}
          >
            {note ? <Trans>Add to ideas</Trans> : <Trans>What was this?</Trans>}
          </Button>
        )}
      </View>

      {isNaming && (
        <View style={{ gap: 6, padding: '4px 0 10px' }}>
          {candidates.length > 0 && (
            <>
              <Text style={{ fontSize: 13 }}>
                <Trans>One of the ideas?</Trans>
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {candidates.map(idea => (
                  <Button
                    key={idea.id}
                    onPress={() => {
                      onPickIdea(idea);
                      setIsNaming(false);
                    }}
                    style={{ minHeight: touchHeight, maxWidth: '100%' }}
                  >
                    <Text
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {idea.title}
                    </Text>
                  </Button>
                ))}
              </View>
            </>
          )}
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Input
              aria-label={t('What it was')}
              aria-invalid={error != null || undefined}
              placeholder={
                candidates.length > 0
                  ? t('Or something not on the list')
                  : t('What it was')
              }
              autoFocus={candidates.length === 0}
              value={title}
              onChangeValue={setTitle}
              onEnter={() => void save()}
              onEscape={() => setIsNaming(false)}
              style={{
                flex: '1 1 180px',
                height: touchHeight,
                ...(error ? { borderColor: theme.errorText } : null),
              }}
            />
            <Button
              variant="bare"
              onPress={() => setIsNaming(false)}
              style={{ minHeight: touchHeight }}
            >
              <Trans>Close</Trans>
            </Button>
            <Button
              variant="primary"
              onPress={() => void save()}
              style={{ minHeight: touchHeight }}
            >
              <Trans>Save</Trans>
            </Button>
          </View>
          {error && (
            <Text role="alert" style={{ fontSize: 13, color: theme.errorText }}>
              {error}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
