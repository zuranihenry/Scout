import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Icon, Text, useTheme } from 'react-native-paper';
import type { AppTheme } from '../theme';
import { noticeText, type TrackerNotice } from '../context/RedErrorContext';
import { TRACKERS } from '../services/gazelle';

interface Props {
  notice: TrackerNotice;
  onRetry: () => void;
  onSettings: () => void;
}

export default function KeyNotice({ notice, onRetry, onSettings }: Props) {
  const { colors } = useTheme<AppTheme>();
  const { name, authRetry } = TRACKERS[notice.tracker];
  const color = colors.onErrorContainer;
  const title = notice.kind === 'banned'
    ? `${name} banned this IP address`
    : `${name} ${notice.tracker === 'red' ? 'key' : 'token'} rejected`;

  return (
    <View style={[styles.card, { backgroundColor: colors.errorContainer }]} accessibilityLiveRegion="polite">
      <View style={styles.title}>
        <Icon source="alert-outline" size={24} color={color} />
        <Text variant="titleMedium" style={[styles.fill, { color }]}>{title}</Text>
      </View>
      <Text variant="bodyMedium" style={{ color }}>{noticeText(notice)}</Text>
      {notice.kind === 'rejected' && (
        <View style={styles.buttons}>
          {authRetry && <Button textColor={color} onPress={onRetry}>Try again</Button>}
          <Button mode="contained" buttonColor={colors.error} textColor={colors.onError} onPress={onSettings}>
            Settings
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 16,
    borderRadius: 12,
    rowGap: 4,
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
  },
  fill: {
    flex: 1,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    columnGap: 8,
    marginTop: 12,
  },
});
