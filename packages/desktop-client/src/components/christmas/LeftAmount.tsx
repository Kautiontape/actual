// ktn: "how much is left" for one person (docs/ktn/christmas.md).
import { useTranslation } from 'react-i18next';

import type { CSSProperties } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';

import { FinancialText } from '#components/FinancialText';
import { useFormat } from '#hooks/useFormat';

type LeftAmountProps = {
  left: number;
  isEstimate: boolean;
  style?: CSSProperties;
};

// Overspending is said in words as well as shown in the negative color.
export function LeftAmount({ left, isEstimate, style }: LeftAmountProps) {
  const { t } = useTranslation();
  const format = useFormat();

  let label: string;
  if (left < 0) {
    label = t('over by {{amount}}', { amount: format(-left, 'financial') });
  } else if (isEstimate) {
    label = t('about {{amount}} left', {
      amount: format(left, 'financial-no-decimals'),
    });
  } else {
    label = t('{{amount}} left', { amount: format(left, 'financial') });
  }

  return (
    <FinancialText
      style={{
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color: left < 0 ? theme.errorText : undefined,
        ...style,
      }}
    >
      {label}
    </FinancialText>
  );
}
