import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Appbar,
  Avatar,
  Button,
  Chip,
  Dialog,
  Divider,
  Icon,
  IconButton,
  Menu,
  Portal,
  Searchbar,
  Text,
  TouchableRipple,
  useTheme,
} from 'react-native-paper';
import { router, usePreventRemove } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DiscogsSearchResult } from '../types';
import type { AppTheme } from '../theme';
import { usePressing } from '../context/PressingContext';
import { usePressingFilters, type PressingFilter } from '../hooks/usePressingFilters';
import { usePressingDetails, detailSections } from '../hooks/usePressingDetails';
import { stripDiscogsDisambiguator } from '../services/discogs';
import { mostCommonId, searchImage } from '../services/pressings';
import { carrierOf, isPictureDisc, vinylColor, vinylText } from '../services/format';
import { monoText } from '../theme/type';
import Sleeve, { sleeveWidth } from '../components/Sleeve';
import ConfirmDialog from '../components/ConfirmDialog';

const TEXT_EDGE = 16 + sleeveWidth(40);

export default function PressingScreen() {
  const { session } = usePressing();
  const left = useRef(false);
  // Keeps the content in place while the screen slides away
  const shownRef = useRef(session);
  if (session && !left.current) shownRef.current = session;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const theme = useTheme<AppTheme>();
  const insets = useSafeAreaInsets();
  const shown = shownRef.current;
  const candidates = shown?.candidates ?? [];
  const loading = !!session?.loading;
  const { query, setQuery, filters, setFilter, clear, filtered } = usePressingFilters(candidates);
  const { results, summary, detail, loading: detailLoading, load, searching, rateLimited, tooMany } = usePressingDetails(filtered, query);
  const topId = useMemo(() => mostCommonId(candidates), [candidates]);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [openFilter, setOpenFilter] = useState<PressingFilter | null>(null);

  // Paper closes an open menu on back but doesn't consume the press
  usePreventRemove(loading || (!!session && openFilter !== null), () => {});

  useEffect(() => {
    if (!session && !left.current) {
      left.current = true;
      router.back();
    }
  }, [session]);

  // Still open when the screen goes away: the back button closed it
  useEffect(() => () => {
    if (!left.current) sessionRef.current?.onDismiss();
  }, []);

  if (!shown) return null;

  const select = (candidate: DiscogsSearchResult, handler = shown.onSelect) => {
    Keyboard.dismiss();
    setChosenId(candidate.id);
    handler(candidate, detail(candidate.id) ?? undefined);
  };

  const toggleExpanded = (id: number) => {
    if (!expandedIds.has(id) && detail(id) === undefined) load(id);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const dismissError = () => sessionRef.current?.onErrorDismiss();

  let hint = '';
  if (searching) hint = 'Searching pressing details';
  else if (rateLimited) hint = 'Discogs rate limit reached. Try again shortly.';
  else if (tooMany) hint = 'Narrow to 20 results or fewer to also search runouts and notes';

  const filtering = filters.some((filter) => filter.value);
  const muted = { color: theme.colors.onSurfaceVariant };

  const renderItem = ({ item: candidate }: { item: DiscogsSearchResult }) => {
    const labels = [...new Set((candidate.label ?? []).map(stripDiscogsDisambiguator).filter(Boolean))];
    const origin = [labels.join(', '), candidate.country].filter(Boolean).join(' · ');
    const expanded = expandedIds.has(candidate.id);
    const found = detail(candidate.id);
    return (
      <TouchableRipple onPress={() => select(candidate)} disabled={loading} accessibilityRole="button">
        <View>
          <View style={styles.item}>
            <Sleeve
              uri={searchImage(candidate) || shown.coverMap?.get(candidate.id)}
              carrier={carrierOf(candidate.format)} vinylColor={vinylColor(vinylText(candidate.formats))} pictureDisc={isPictureDisc(candidate.format)}
              size={40}
            />
            <View style={styles.text}>
              {!!candidate.catno && (
                <Text variant="bodyLarge" style={monoText} numberOfLines={1}>{candidate.catno}</Text>
              )}
              {!!origin && <Text variant="bodyMedium" style={muted} numberOfLines={1}>{origin}</Text>}
              {candidate.id === topId && <Text variant="labelMedium" style={muted}>Most common</Text>}
              {candidate.id === shown.currentId && (
                <Text variant="labelMedium" style={{ color: theme.colors.primary }}>Current</Text>
              )}
            </View>
            {loading && candidate.id === chosenId ? (
              <ActivityIndicator style={styles.expand} />
            ) : (
              <IconButton
                icon={expanded ? 'chevron-up' : 'chevron-down'}
                onPress={() => toggleExpanded(candidate.id)}
                disabled={loading}
                style={styles.expand}
                accessibilityLabel={expanded ? 'Hide pressing details' : 'Show pressing details'}
              />
            )}
          </View>
          {expanded && (
            <View style={styles.details}>
              {found ? (
                detailSections(found).map((section) => (
                  <View key={section.title}>
                    <Text variant="labelSmall" style={muted}>{section.title}</Text>
                    {section.values.map((line, index) => (
                      <Text key={index} variant="bodySmall" numberOfLines={section.title === 'Notes' ? 4 : undefined}>
                        {line}
                      </Text>
                    ))}
                  </View>
                ))
              ) : found === null ? (
                <Text variant="bodySmall" style={muted}>No details on Discogs</Text>
              ) : detailLoading(candidate.id) ? (
                <ActivityIndicator size="small" style={styles.detailsLoading} />
              ) : (
                <Text variant="bodySmall" style={{ color: theme.colors.error }} onPress={() => load(candidate.id)}>
                  Couldn't load details. Tap to try again.
                </Text>
              )}
            </View>
          )}
        </View>
      </TouchableRipple>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.surface }]}>
      <Appbar.Header mode="small">
        <Appbar.Action
          icon="close"
          accessibilityLabel="Close"
          disabled={loading}
          onPress={() => sessionRef.current?.onDismiss()}
        />
        <Appbar.Content title="Choose pressing" />
      </Appbar.Header>
      <Searchbar
        mode="bar"
        value={query}
        onChangeText={setQuery}
        placeholder="Matrix, catalog number or label"
        autoCapitalize="none"
        autoCorrect={false}
        clearAccessibilityLabel="Clear search"
        elevation={0}
        style={[styles.search, { backgroundColor: theme.colors.surfaceContainerHigh }]}
      />
      {filters.length > 0 && (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chips}
          >
            {filters.map((filter) => (
              <Menu
                key={filter.key}
                visible={openFilter === filter.key}
                onDismiss={() => setOpenFilter(null)}
                anchorPosition="bottom"
                statusBarHeight={0}
                anchor={
                  <Chip
                    mode="outlined"
                    selected={!!filter.value}
                    disabled={loading}
                    onPress={() => setOpenFilter(filter.key)}
                    style={styles.chip}
                  >
                    {filter.value ?? filter.label}{' '}
                    <Icon
                      source="menu-down"
                      size={18}
                      color={filter.value ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant}
                    />
                  </Chip>
                }
              >
                {filter.options.map((option) => (
                  <Menu.Item
                    key={option}
                    title={option}
                    trailingIcon={option === filter.value ? 'check' : undefined}
                    onPress={() => {
                      setFilter(filter.key, option === filter.value ? null : option);
                      setOpenFilter(null);
                    }}
                  />
                ))}
              </Menu>
            ))}
          </ScrollView>
        </View>
      )}
      <FlatList
        data={results}
        keyExtractor={(candidate) => String(candidate.id)}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        ListHeaderComponent={
          <>
            {!!hint && <Text variant="bodySmall" style={[styles.note, muted]}>{hint}</Text>}
            {!!summary && <Text variant="bodySmall" style={[styles.note, muted]}>{summary}</Text>}
          </>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text variant="bodyMedium" style={muted}>No pressings match these filters.</Text>
            {filtering && <Button onPress={clear}>Clear filters</Button>}
          </View>
        }
        ListFooterComponent={
          shown.onUnsure && results.length > 0 ? (
            <>
              <Divider style={styles.divider} />
              <TouchableRipple
                onPress={() => select(results[0]!, shown.onUnsure)}
                disabled={loading}
                accessibilityRole="button"
              >
                <View style={styles.unsure}>
                  <Avatar.Icon
                    icon="help-circle-outline"
                    size={40}
                    color={theme.colors.onSurfaceVariant}
                    style={{ backgroundColor: theme.colors.surfaceContainerHigh }}
                  />
                  <View style={styles.unsureText}>
                    <Text variant="bodyLarge">Not sure</Text>
                    <Text variant="bodyMedium" style={muted}>Adds the release as an unconfirmed pressing.</Text>
                  </View>
                </View>
              </TouchableRipple>
            </>
          ) : undefined
        }
      />
      <ConfirmDialog
        visible={!!session?.error && session.errorRemovable}
        title="Couldn't load this pressing"
        message={shown.error ?? undefined}
        confirmLabel="Remove from results"
        onConfirm={dismissError}
        onDismiss={dismissError}
      />
      <Portal>
        <Dialog visible={!!session?.error && !session.errorRemovable} onDismiss={dismissError}>
          <Dialog.Title>Couldn't load this pressing</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">{shown.error}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={dismissError}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  search: {
    marginHorizontal: 16,
    marginVertical: 4,
  },
  chips: {
    height: 48,
    alignItems: 'center',
    paddingHorizontal: 16,
    columnGap: 8,
  },
  chip: {
    borderRadius: 12,
  },
  note: {
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  item: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  expand: {
    width: 48,
    height: 48,
    margin: 0,
  },
  details: {
    paddingLeft: TEXT_EDGE,
    paddingRight: 24,
    paddingBottom: 12,
    rowGap: 6,
  },
  detailsLoading: {
    alignSelf: 'flex-start',
  },
  empty: {
    alignItems: 'center',
    padding: 24,
    rowGap: 8,
  },
  divider: {
    marginTop: 8,
    marginHorizontal: 16,
  },
  unsure: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 24,
  },
  unsureText: {
    flex: 1,
    marginLeft: TEXT_EDGE - 16 - 40,
  },
});
