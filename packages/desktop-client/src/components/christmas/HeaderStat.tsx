// ktn: one figure in the Christmas banner (docs/ktn/christmas.md).
import type { ReactNode } from 'react';

import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';

import { FinancialText } from '#components/FinancialText';

import { festive } from './festive';

type HeaderStatProps = {
  label: string;
  children: ReactNode;
};

export function HeaderStat({ label, children }: HeaderStatProps) {
  return (
    <View>
      <Text style={{ fontSize: 12, color: festive.onPineSubdued }}>
        {label}
      </Text>
      <FinancialText style={{ fontSize: 17, fontWeight: 600 }}>
        {children}
      </FinancialText>
    </View>
  );
}
