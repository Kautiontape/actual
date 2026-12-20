// ktn: the Christmas Shopping page (docs/ktn/christmas.md).
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';

import { MobilePageHeader, Page, PageHeader } from '#components/Page';
import { useNavigate } from '#hooks/useNavigate';

import { ChristmasHeader } from './ChristmasHeader';
import { quietText } from './listText';
import { PersonRow } from './PersonRow';
import { useChristmas } from './useChristmas';
import type { PersonView } from './useChristmas';
import { WrappedCard } from './WrappedCard';

export function ChristmasPage() {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const navigate = useNavigate();
  const view = useChristmas();

  // One card is open at a time. This device owner's own card is wrapped
  // whenever it is not the open one, so closing it wraps it again.
  const [openId, setOpenId] = useState<string | null>(null);
  const touchHeight = isNarrowWidth ? 40 : undefined;

  const toShop = view.people
    .filter(p => !p.isDone)
    .sort((a, b) => b.summary.remaining - a.summary.remaining);
  const done = view.people
    .filter(p => p.isDone)
    .sort((a, b) => a.name.localeCompare(b.name));

  const sectionHeading = (text: string, aside?: string): ReactNode => (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        margin: '18px 2px 8px',
        flexShrink: 0,
      }}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: 0.3,
          textTransform: 'uppercase',
          color: quietText,
        }}
      >
        {text}
      </Text>
      {aside && <Text style={{ fontSize: 13, color: quietText }}>{aside}</Text>}
    </View>
  );

  const list = (people: PersonView[]): ReactNode => (
    <View
      style={{
        flexShrink: 0,
        backgroundColor: theme.tableBackground,
        border: `1px solid ${theme.tableBorder}`,
        borderTop: 'none',
        borderRadius: 6,
        overflow: 'hidden',
      }}
    >
      {people.map(person =>
        person.isMe && openId !== person.id ? (
          <WrappedCard
            key={person.id}
            person={person}
            onPeek={() => setOpenId(person.id)}
          />
        ) : (
          <PersonRow
            key={person.id}
            person={person}
            isOpen={openId === person.id}
            onToggle={() => setOpenId(openId === person.id ? null : person.id)}
            year={view.year}
            names={view.names}
            me={view.me}
            onWrap={person.isMe ? () => setOpenId(null) : undefined}
          />
        ),
      )}
    </View>
  );

  let content: ReactNode;
  if (view.isLoading && view.people.length === 0) {
    content = (
      <Text style={{ color: quietText, padding: 20 }}>
        <Trans>Loading…</Trans>
      </Text>
    );
  } else if (!view.groupId) {
    content = (
      <View
        style={{
          alignItems: 'flex-start',
          gap: 12,
          padding: 20,
          backgroundColor: theme.tableBackground,
          border: `1px solid ${theme.tableBorder}`,
          borderRadius: 6,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: 500 }}>
          {t('Choose your Christmas category group to get started.')}
        </Text>
        <Text style={{ color: quietText }}>
          {t(
            'Each category in that group becomes a person to shop for. You can leave some out and add categories from other groups.',
          )}
        </Text>
        <Button
          variant="primary"
          onPress={() => navigate('/christmas/setup')}
          style={{ minHeight: touchHeight }}
        >
          <Trans>Set up</Trans>
        </Button>
      </View>
    );
  } else {
    content = (
      <>
        <ChristmasHeader
          year={view.year}
          daysLeft={view.daysLeft}
          totals={view.totals}
          spare={view.spare}
          people={view.people}
        />

        {view.people.length === 0 && (
          <View
            style={{
              alignItems: 'flex-start',
              gap: 10,
              padding: '20px 2px',
              flexShrink: 0,
            }}
          >
            <Text>
              <Trans>
                Nobody is on the list yet. Tick the people you are shopping for.
              </Trans>
            </Text>
            <Button
              variant="primary"
              onPress={() => navigate('/christmas/setup')}
              style={{ minHeight: touchHeight }}
            >
              <Trans>Choose who is on the list</Trans>
            </Button>
          </View>
        )}

        {toShop.length > 0 && (
          <>
            {sectionHeading(
              t('Still to shop · {{count}}', { count: toShop.length }),
              t('most left first'),
            )}
            {list(toShop)}
          </>
        )}

        {done.length > 0 && (
          <>
            {sectionHeading(t('Done · {{count}}', { count: done.length }))}
            {list(done)}
          </>
        )}

        <View
          style={{
            alignItems: 'flex-start',
            gap: 4,
            margin: '16px 2px 0',
            fontSize: 13,
            color: quietText,
            flexShrink: 0,
          }}
        >
          {view.hidden.length > 0 && (
            <Text>
              {t('Not this year (hidden in the budget): {{names}}', {
                names: view.hidden.map(c => c.name).join(' · '),
              })}
            </Text>
          )}
          {view.leftOut.length > 0 && (
            <Text>
              {t('Left out, counted as spare money: {{names}}', {
                names: view.leftOut.map(c => c.name).join(' · '),
              })}
            </Text>
          )}
          {view.people.length > 0 && (
            <Button
              onPress={() => navigate('/christmas/setup')}
              style={{ marginTop: 6, minHeight: touchHeight }}
            >
              <Trans>Change who is on this list</Trans>
            </Button>
          )}
        </View>
      </>
    );
  }

  return (
    <Page
      header={
        isNarrowWidth ? (
          <MobilePageHeader title={t('Christmas')} />
        ) : (
          <PageHeader title={t('Christmas')} />
        )
      }
      padding={0}
    >
      <View
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: isNarrowWidth ? undefined : 'auto',
          // Opening a card must not shift the page sideways.
          scrollbarGutter: isNarrowWidth ? undefined : 'stable',
          padding: isNarrowWidth ? '10px 10px 90px' : '0 20px 30px',
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 1000,
            alignSelf: 'center',
            flexShrink: 0,
          }}
        >
          {content}
        </View>
      </View>
    </Page>
  );
}
