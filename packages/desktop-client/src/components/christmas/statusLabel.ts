// ktn: the words for a person's shopping status (docs/ktn/christmas.md).
import type { PersonStatus } from '@actual-app/core/shared/christmas';
import type { TFunction } from 'i18next';

export function statusLabel(status: PersonStatus, t: TFunction): string {
  switch (status) {
    case 'done':
      return t('Done');
    case 'started':
      return t('Started');
    case 'ideas':
      return t('Ideas only');
    default:
      return t('Nothing yet');
  }
}
