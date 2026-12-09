// ktn: how a purchase is named on the Christmas page (docs/ktn/christmas.md).
import * as monthUtils from '@actual-app/core/shared/months';
import type { Locale } from 'date-fns';
import type { TFunction } from 'i18next';

import type { Purchase } from './useChristmas';

// "Amazon · Dec 3", the way it reads in the register.
export function purchaseLabel(
  purchase: Purchase,
  locale: Locale,
  t: TFunction,
): string {
  return (
    (purchase.payee_name || t('No payee')) +
    ' · ' +
    monthUtils.format(purchase.date, 'MMM d', locale)
  );
}
