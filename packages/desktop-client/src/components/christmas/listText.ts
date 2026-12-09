// ktn: secondary text on the Christmas Shopping page (docs/ktn/christmas.md).
import { theme } from '@actual-app/components/theme';

// `pageTextSubdued` measures about 2:1 on the table and page backgrounds in
// the light theme, which is too pale for the 12-13px detail this page carries.
// `tableHeaderText` is the app's quiet text that still reads at 4.5:1 or
// better on both backgrounds in the light, dark and midnight themes.
export const quietText = theme.tableHeaderText;
