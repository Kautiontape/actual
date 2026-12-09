// ktn: add or edit a gift idea (docs/ktn/christmas.md).
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Input } from '@actual-app/components/input';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { useFormat } from '#hooks/useFormat';

import type { IdeaDraft } from './christmasMutations';

type IdeaFormProps = {
  // Present when editing; absent for the add form, which clears after saving
  // so several ideas can be added in a row.
  initial?: IdeaDraft;
  amountLabel: string;
  // The cost comes from a matched purchase, so it is shown but not typed.
  isAmountLocked?: boolean;
  submitLabel: string;
  shouldFocus?: boolean;
  onSubmit: (draft: IdeaDraft) => Promise<unknown>;
  onCancel?: () => void;
  onDelete?: () => void;
};

type InvalidField = 'title' | 'amount';

export function IdeaForm({
  initial,
  amountLabel,
  isAmountLocked = false,
  submitLabel,
  shouldFocus = false,
  onSubmit,
  onCancel,
  onDelete,
}: IdeaFormProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const format = useFormat();

  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [amount, setAmount] = useState(
    initial?.amount != null ? format.forEdit(initial.amount) : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<InvalidField | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const isEditing = initial != null;
  const touchHeight = isNarrowWidth ? 40 : undefined;
  const invalidStyle = { borderColor: theme.errorText };

  function fail(field: InvalidField, message: string) {
    setInvalidField(field);
    setError(message);
  }

  async function submit() {
    if (!title.trim()) {
      fail('title', t('Give the idea a name.'));
      return;
    }
    const typed = isAmountLocked ? '' : amount.trim();
    const parsed = typed === '' ? null : format.fromEdit(typed, null);
    if (typed !== '' && parsed == null) {
      fail('amount', t("That amount doesn't look like a number."));
      return;
    }
    if (parsed != null && parsed < 0) {
      fail('amount', t('Enter the cost without a minus sign.'));
      return;
    }

    setError(null);
    setInvalidField(null);
    setIsSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        url: url.trim() || null,
        note: note.trim() || null,
        amount: parsed,
      });
      if (!isEditing) {
        setTitle('');
        setUrl('');
        setNote('');
        setAmount('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={{ gap: 6 }}>
      <View
        style={{
          display: 'grid',
          gridTemplateColumns: isNarrowWidth
            ? 'minmax(0, 1fr) 96px'
            : 'minmax(0, 2fr) minmax(0, 2fr) 96px',
          gap: 6,
        }}
      >
        <Input
          aria-label={t('Gift idea')}
          aria-invalid={invalidField === 'title' || undefined}
          placeholder={t('Gift idea')}
          autoFocus={shouldFocus}
          value={title}
          onChangeValue={setTitle}
          onEnter={() => void submit()}
          onEscape={onCancel}
          style={{
            height: touchHeight,
            gridColumn: isNarrowWidth ? '1 / -1' : undefined,
            ...(invalidField === 'title' ? invalidStyle : null),
          }}
        />
        <Input
          aria-label={t('Link (optional)')}
          placeholder={t('Link (optional)')}
          value={url}
          onChangeValue={setUrl}
          onEnter={() => void submit()}
          onEscape={onCancel}
          inputMode="url"
          style={{ height: touchHeight }}
        />
        <Input
          aria-label={amountLabel}
          aria-invalid={invalidField === 'amount' || undefined}
          placeholder={amountLabel}
          disabled={isAmountLocked}
          title={
            isAmountLocked
              ? t('The cost comes from the matched purchase.')
              : undefined
          }
          value={amount}
          onChangeValue={setAmount}
          onEnter={() => void submit()}
          onEscape={onCancel}
          inputMode="decimal"
          style={{
            height: touchHeight,
            textAlign: 'right',
            ...(invalidField === 'amount' ? invalidStyle : null),
          }}
        />
        <Input
          aria-label={t('Note (optional)')}
          placeholder={t('Note (optional): size, color, where it came up')}
          value={note}
          onChangeValue={setNote}
          onEnter={() => void submit()}
          onEscape={onCancel}
          style={{ height: touchHeight, gridColumn: '1 / -1' }}
        />
      </View>

      {error && (
        <Text role="alert" style={{ fontSize: 13, color: theme.errorText }}>
          {error}
        </Text>
      )}

      {isConfirmingDelete && onDelete ? (
        <View
          role="group"
          aria-label={t('Confirm delete')}
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 6,
          }}
        >
          <Text style={{ fontSize: 13, marginRight: 'auto' }}>
            <Trans>Delete this idea for good?</Trans>
          </Text>
          <Button
            autoFocus
            onPress={() => setIsConfirmingDelete(false)}
            style={{ minHeight: touchHeight }}
          >
            <Trans>Keep it</Trans>
          </Button>
          <Button
            onPress={onDelete}
            style={{ minHeight: touchHeight, color: theme.errorText }}
          >
            <Trans>Delete</Trans>
          </Button>
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6,
            justifyContent: 'flex-end',
          }}
        >
          {onDelete && (
            <Button
              variant="bare"
              onPress={() => setIsConfirmingDelete(true)}
              style={{
                minHeight: touchHeight,
                color: theme.errorText,
                marginRight: 'auto',
              }}
            >
              <Trans>Delete…</Trans>
            </Button>
          )}
          {onCancel && (
            <Button
              variant="bare"
              onPress={onCancel}
              style={{ minHeight: touchHeight }}
            >
              {isEditing ? t('Cancel') : t('Close')}
            </Button>
          )}
          <Button
            variant="primary"
            isDisabled={isSaving}
            onPress={() => void submit()}
            style={{ minHeight: touchHeight }}
          >
            {submitLabel}
          </Button>
        </View>
      )}
    </View>
  );
}
