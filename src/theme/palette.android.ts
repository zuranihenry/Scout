import { useMemo } from 'react';
import { useTheme } from 'react-native-paper';
import type { AppTheme } from './index';
import type { Palette } from '../types';

function mix(fg: string, bg: string, t: number) {
  const channel = (start: number) => {
    const value = t * parseInt(fg.slice(start, start + 2), 16) + (1 - t) * parseInt(bg.slice(start, start + 2), 16);
    return Math.round(value).toString(16).padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

export function usePalette(): Palette {
  const { dark, colors } = useTheme<AppTheme>();

  return useMemo(() => {
    // Always mixed over the row surface, so each scheme has a single tint
    const tagTint = mix(colors.primary, colors.surfaceContainer, 0.17);
    return {
      dark,
      accent: colors.primary,
      solid: colors.primary,
      onSolid: colors.onPrimary,
      tagTint,
      tagTintCard: mix(colors.primary, colors.surfaceContainerHighest, dark ? 0.3 : 0.17),
      onTagTint: colors.onPrimaryContainer,
      ground: colors.surface,
      edge: colors.outline,
      line: colors.onSurfaceVariant,
      lineFaint: colors.outlineVariant,
      crate: colors.surfaceContainerHighest,
      sleeve: colors.primaryContainer,
      sleeveLine: colors.primary,
      placeholder: colors.surfaceContainerHighest,
      text: colors.onSurface,
      muted: colors.onSurfaceVariant,
      quiet: colors.onSurfaceVariant,
      faint: colors.outline,
      accentText: colors.primary,
      tabBar: {
        tintColor: colors.primary,
        backgroundColor: colors.surfaceContainer,
        indicatorColor: colors.secondaryContainer,
        rippleColor: colors.surfaceDisabled, // onSurface at 12%
        iconColor: { default: colors.onSurfaceVariant, selected: colors.onSecondaryContainer },
        labelStyle: {
          default: { color: colors.onSurfaceVariant },
          selected: { color: colors.secondary },
        },
      },
    };
  }, [dark, colors]);
}
