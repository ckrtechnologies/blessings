// GENERATED from prototype/teacher-app/theme/source/component/*.json — do not edit by hand.
import { colors } from './colors';
import { radius } from './radius';

export const components = {
  button: {
    height: 52,
    heightSm: 40,
    radius: radius.md,
    primaryBg: colors.actionPrimary,
    primaryBgPressed: colors.actionPrimaryPressed,
    primaryFg: colors.textInverse,
    secondaryBg: colors.actionPrimarySoft,
    secondaryFg: colors.textBrand,
  },
  header: {
    height: 56,
    bg: colors.actionPrimary,
    fg: colors.textInverse,
  },
  input: {
    height: 52,
    radius: radius.md,
    bg: colors.bgSurface,
    border: colors.borderStrong,
    borderFocus: colors.actionPrimary,
    borderError: colors.error,
  },
  tabBar: {
    height: 64,
    bg: colors.bgSurface,
    active: colors.actionPrimary,
    inactive: colors.textSecondary,
  },
};
