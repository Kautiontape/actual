// ktn: who is on the Christmas list (docs/ktn/christmas.md).
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { SvgCheveronLeft } from '@actual-app/components/icons/v1';
import { Select } from '@actual-app/components/select';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { personName } from '@actual-app/core/shared/christmas';

import { Checkbox } from '#components/forms';
import { MobileBackButton } from '#components/mobile/MobileBackButton';
import { MobilePageHeader, Page, PageHeader } from '#components/Page';
import { useCategories } from '#hooks/useCategories';
import { useLocalPref } from '#hooks/useLocalPref';
import { useNavigate } from '#hooks/useNavigate';
import { useSyncedPref } from '#hooks/useSyncedPref';

import { setPersonIncluded } from './christmasMutations';
import { quietText } from './listText';
import { useChristmas } from './useChristmas';

export function ChristmasSetup() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const navigate = useNavigate();
  const view = useChristmas();
  const { data: categoryData } = useCategories();
  const [groupId, setGroupId] = useSyncedPref('christmas-group');
  const [me, setMe] = useLocalPref('christmas.me');

  const groups = (categoryData?.grouped ?? []).filter(g => !g.is_income);
  const group = groups.find(g => g.id === groupId);
  const includedState = new Map(view.peopleRows.map(p => [p.id, p.included]));

  const groupCategories = group?.categories ?? [];
  const extras = view.categories.filter(
    c => c.group !== groupId && includedState.get(c.id) === 1,
  );
  const candidates = groups
    .filter(g => g.id !== groupId)
    .flatMap(g =>
      (g.categories ?? [])
        .filter(c => !c.hidden && includedState.get(c.id) !== 1)
        .map(c => [c.id, `${g.name}: ${c.name}`] as const),
    );

  const section = (title: string, hint: string, body: ReactNode): ReactNode => (
    <View
      style={{
        gap: 8,
        padding: 16,
        backgroundColor: theme.tableBackground,
        border: `1px solid ${theme.tableBorder}`,
        borderRadius: 6,
        flexShrink: 0,
      }}
    >
      <Text style={{ fontSize: 15, fontWeight: 500 }}>{title}</Text>
      <Text style={{ fontSize: 13, color: quietText, maxWidth: 640 }}>
        {hint}
      </Text>
      {body}
    </View>
  );

  const checkRow = (
    id: string,
    label: string,
    isChecked: boolean,
    onChange: (isChecked: boolean) => void,
    isDisabled = false,
  ): ReactNode => (
    <label
      key={id}
      style={{
        display: 'flex',
        alignItems: 'center',
        minHeight: isNarrowWidth ? 40 : 28,
        color: isDisabled ? quietText : theme.pageText,
      }}
    >
      <Checkbox
        checked={isChecked}
        disabled={isDisabled}
        onChange={e => onChange(e.currentTarget.checked)}
      />
      {label}
    </label>
  );

  return (
    <Page
      header={
        isNarrowWidth ? (
          <MobilePageHeader
            title={t('Christmas setup')}
            leftContent={
              <MobileBackButton onPress={() => navigate('/christmas')} />
            }
          />
        ) : (
          <PageHeader title={t('Christmas setup')} />
        )
      }
      padding={0}
    >
      <View
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: isNarrowWidth ? undefined : 'auto',
          padding: isNarrowWidth ? '10px 10px 90px' : '0 20px 30px',
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 1000,
            alignSelf: 'center',
            gap: 14,
            flexShrink: 0,
          }}
        >
          {!isNarrowWidth && (
            <Button
              variant="bare"
              onPress={() => navigate('/christmas')}
              style={{ alignSelf: 'flex-start', marginLeft: -5 }}
            >
              <SvgCheveronLeft
                aria-hidden
                width={14}
                height={14}
                style={{ marginRight: 4 }}
              />
              <Trans>Back to the list</Trans>
            </Button>
          )}

          {section(
            t('Christmas group'),
            t('Every category in this group is a person to shop for.'),
            <Select
              value={groupId ?? ''}
              defaultLabel={t('Choose a group')}
              options={groups.map(g => [g.id, g.name] as const)}
              onChange={setGroupId}
              style={{ maxWidth: 360 }}
            />,
          )}

          {group &&
            section(
              t('Who is on the list'),
              t(
                'Untick anyone you are not shopping for, or anything that is not a person. Money in an unticked category counts as spare. Categories hidden in the budget are always left off.',
              ),
              <>
                {groupCategories.map(category =>
                  checkRow(
                    category.id,
                    category.hidden
                      ? t('{{name}} (hidden in the budget)', {
                          name: personName(category.name),
                        })
                      : personName(category.name),
                    !category.hidden && includedState.get(category.id) !== 0,
                    isChecked =>
                      void setPersonIncluded(category.id, isChecked ? null : 0),
                    category.hidden,
                  ),
                )}
                {extras.map(category =>
                  checkRow(
                    category.id,
                    t('{{name}} (from another group)', {
                      name: personName(category.name),
                    }),
                    true,
                    () => void setPersonIncluded(category.id, null),
                  ),
                )}
                {candidates.length > 0 && (
                  <Select
                    value=""
                    defaultLabel={t('Add a category from another group…')}
                    options={candidates}
                    onChange={id => void setPersonIncluded(id, 1)}
                    style={{ marginTop: 6, maxWidth: 360 }}
                  />
                )}
              </>,
            )}

          {group &&
            section(
              t('Which one is you?'),
              t(
                'For this device only. Your own card stays wrapped so the page does not spoil your gifts.',
              ),
              <Select
                value={me ?? ''}
                options={[
                  ['', t('Nobody on this device')] as const,
                  ...view.people.map(p => [p.id, p.name] as const),
                ]}
                onChange={setMe}
                style={{ maxWidth: 360 }}
              />,
            )}

          <Button
            variant="primary"
            onPress={() => navigate('/christmas')}
            style={{
              alignSelf: 'flex-start',
              minHeight: isNarrowWidth ? 40 : undefined,
            }}
          >
            <Trans>Back to the list</Trans>
          </Button>
        </View>
      </View>
    </Page>
  );
}
