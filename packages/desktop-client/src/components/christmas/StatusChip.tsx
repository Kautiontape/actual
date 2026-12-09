// ktn: a person's shopping status (docs/ktn/christmas.md).
import { useTranslation } from 'react-i18next';

import { Text } from '@actual-app/components/text';
import { theme } from '@actual-app/components/theme';
import type { PersonStatus } from '@actual-app/core/shared/christmas';

import { quietText } from './listText';
import { statusLabel } from './statusLabel';

type StatusChipProps = {
  status: PersonStatus;
};

// Every state is a bordered pill, so it reads as a chip in every theme. The
// two "not started" states stay outlined and quiet; started and done are
// filled. The pairs below hold 4.5:1 in the light, dark and midnight themes.
export function StatusChip({ status }: StatusChipProps) {
  const { t } = useTranslation();

  let colors = {
    backgroundColor: 'transparent',
    borderColor: theme.tableBorder,
    color: quietText,
  };
  if (status === 'done') {
    colors = {
      backgroundColor: theme.noticeBackgroundLight,
      borderColor: theme.noticeBorder,
      color: theme.noticeText,
    };
  } else if (status === 'started') {
    colors = {
      backgroundColor: theme.warningBackground,
      borderColor: theme.warningBorder,
      color: theme.warningTextDark,
    };
  }

  return (
    <Text
      style={{
        ...colors,
        borderWidth: 1,
        borderStyle: 'solid',
        fontSize: 12,
        padding: '1px 7px',
        borderRadius: 4,
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      {statusLabel(status, t)}
    </Text>
  );
}
