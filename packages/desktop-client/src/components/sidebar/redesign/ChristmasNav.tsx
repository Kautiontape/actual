import { useTranslation } from 'react-i18next';

import { SvgGift } from '@actual-app/components/icons/v1';

import { NavRow } from './NavRow';

// ktn: the Christmas Shopping entry for the redesigned sidebar, mirroring the
// classic sidebar's item (docs/ktn/christmas.md).
export function ChristmasNav() {
  const { t } = useTranslation();

  return <NavRow title={t('Christmas')} Icon={SvgGift} to="/christmas" />;
}
