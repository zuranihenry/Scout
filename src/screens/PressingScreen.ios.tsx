import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Color, Stack, router, usePreventRemove } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { DiscogsSearchResult } from '../types';
import { usePressing } from '../context/PressingContext';
import { usePressingFilters } from '../hooks/usePressingFilters';
import { usePressingDetails, detailSections } from '../hooks/usePressingDetails';
import { stripDiscogsDisambiguator } from '../services/discogs';
import { mostCommonId, searchImage } from '../services/pressings';
import { carrierOf, isPictureDisc, vinylColor, vinylText } from '../services/format';
import { usePalette } from '../theme/palette';
import { monoText } from '../theme/type';
import Sleeve, { sleeveWidth } from '../components/Sleeve';
import { Group, Row } from '../components/Group';

const TEXT_EDGE = 16 + sleeveWidth(40);

export default function PressingScreen() {
  const { session } = usePressing();
  const left = useRef(false);
  // Keeps the content in place while the sheet slides away
  const shownRef = useRef(session);
  if (session && !left.current) shownRef.current = session;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const palette = usePalette();
  const shown = shownRef.current;
  const candidates = shown?.candidates ?? [];
  const loading = !!session?.loading;
  const { query, setQuery, filters, setFilter, clear, filtered } = usePressingFilters(candidates);
  const { results, summary, detail, loading: detailLoading, load, searching, rateLimited, tooMany } = usePressingDetails(filtered, query);
  const topId = useMemo(() => mostCommonId(candidates), [candidates]);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [chosenId, setChosenId] = useState<number | null>(null);

  usePreventRemove(loading, () => {});

  useEffect(() => {
    if (!session && !left.current) {
      left.current = true;
      router.back();
    }
  }, [session]);

  // Still open when the screen goes away: the sheet was swiped down
  useEffect(() => () => {
    if (!left.current) sessionRef.current?.onDismiss();
  }, []);

  const error = session?.error;
  const errorRemovable = !!session?.errorRemovable;
  useEffect(() => {
    if (!error) return;
    const dismiss = () => sessionRef.current?.onErrorDismiss();
    Alert.alert("Couldn't Load This Pressing", error, [
      ...(errorRemovable ? [{ text: 'Remove from Results', onPress: dismiss }] : []),
      { text: 'OK', onPress: dismiss },
    ]);
  }, [error, errorRemovable]);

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

  let hint = '';
  if (searching) hint = 'Searching pressing details';
  else if (rateLimited) hint = 'Discogs rate limit reached. Try again shortly.';
  else if (tooMany) hint = 'Narrow to 20 results or fewer to also search runouts and notes';

  const filtering = filters.some((filter) => filter.value);
  const note = [styles.note, { color: palette.quiet }];

  return (
    <>
      <Stack.Screen options={{ title: 'Choose Pressing', gestureEnabled: !loading }} />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="xmark"
          accessibilityLabel="Close"
          disabled={loading}
          onPress={() => sessionRef.current?.onDismiss()}
        />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu
          icon="line.3.horizontal.decrease"
          accessibilityLabel="Filter"
          disabled={loading}
          hidden={filters.length === 0}
        >
          {filters.map((filter) => (
            <Stack.Toolbar.Menu key={filter.key} title={filter.label}>
              {filter.options.map((option) => (
                <Stack.Toolbar.MenuAction
                  key={option}
                  isOn={option === filter.value}
                  onPress={() => setFilter(filter.key, option === filter.value ? null : option)}
                >
                  {option}
                </Stack.Toolbar.MenuAction>
              ))}
            </Stack.Toolbar.Menu>
          ))}
          {filtering && <Stack.Toolbar.MenuAction onPress={clear}>Clear Filters</Stack.Toolbar.MenuAction>}
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <Stack.SearchBar
        placeholder="Matrix, catalog number or label"
        placement="stacked"
        hideWhenScrolling={false}
        autoCapitalize="none"
        onChangeText={(e) => setQuery(e.nativeEvent.text)}
        onCancelButtonPress={() => setQuery('')}
      />
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {!!hint && <Text style={note} dynamicTypeRamp="footnote">{hint}</Text>}
        {!!summary && <Text style={note} dynamicTypeRamp="footnote">{summary}</Text>}
        {results.length > 0 ? (
          <Group inset={TEXT_EDGE}>
            {results.map((candidate) => {
              const labels = [...new Set((candidate.label ?? []).map(stripDiscogsDisambiguator).filter(Boolean))];
              const origin = [labels.join(', '), candidate.country].filter(Boolean).join(' · ');
              const expanded = expandedIds.has(candidate.id);
              const found = detail(candidate.id);
              return (
                <View key={candidate.id}>
                  <View style={styles.row}>
                    <Pressable
                      onPress={() => select(candidate)}
                      disabled={loading}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
                    >
                      <Sleeve
                        uri={searchImage(candidate) || shown.coverMap?.get(candidate.id)}
                        carrier={carrierOf(candidate.format)} vinylColor={vinylColor(vinylText(candidate.formats))} pictureDisc={isPictureDisc(candidate.format)}
                        size={40}
                      />
                      <View style={styles.text}>
                        {!!candidate.catno && (
                          <Text style={[styles.catalog, { color: palette.text }]} dynamicTypeRamp="body">
                            {candidate.catno}
                          </Text>
                        )}
                        {!!origin && (
                          <Text style={[styles.origin, { color: palette.muted }]} dynamicTypeRamp="subheadline">
                            {origin}
                          </Text>
                        )}
                        {candidate.id === topId && (
                          <Text style={[styles.mark, { color: palette.quiet }]} dynamicTypeRamp="footnote">
                            Most common
                          </Text>
                        )}
                        {candidate.id === shown.currentId && (
                          <Text style={[styles.mark, { color: palette.accentText }]} dynamicTypeRamp="footnote">
                            Current
                          </Text>
                        )}
                      </View>
                    </Pressable>
                    {loading && candidate.id === chosenId ? (
                      <ActivityIndicator style={styles.info} />
                    ) : (
                      <Pressable
                        onPress={() => toggleExpanded(candidate.id)}
                        disabled={loading}
                        accessibilityRole="button"
                        accessibilityLabel={expanded ? 'Hide pressing details' : 'Show pressing details'}
                        style={styles.info}
                      >
                        <SymbolView name="info.circle" size={24} tintColor={palette.accentText} />
                      </Pressable>
                    )}
                  </View>
                  {expanded && (
                    <View style={styles.details}>
                      {found ? (
                        detailSections(found).map((section) => (
                          <View key={section.title}>
                            <Text style={[styles.mark, { color: palette.muted }]} dynamicTypeRamp="footnote">
                              {section.title}
                            </Text>
                            {section.values.map((line, index) => (
                              <Text
                                key={index}
                                style={[styles.origin, { color: palette.text }]}
                                dynamicTypeRamp="subheadline"
                                numberOfLines={section.title === 'Notes' ? 4 : undefined}
                              >
                                {line}
                              </Text>
                            ))}
                          </View>
                        ))
                      ) : found === null ? (
                        <Text style={[styles.origin, { color: palette.muted }]} dynamicTypeRamp="subheadline">
                          No details on Discogs
                        </Text>
                      ) : detailLoading(candidate.id) ? (
                        <ActivityIndicator style={styles.detailsLoading} />
                      ) : (
                        <Text
                          style={[styles.origin, styles.failed]}
                          dynamicTypeRamp="subheadline"
                          onPress={() => load(candidate.id)}
                        >
                          Couldn't load details. Tap to try again.
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </Group>
        ) : (
          <View style={styles.empty}>
            <Text style={[styles.origin, { color: palette.muted }]} dynamicTypeRamp="subheadline">
              No pressings match these filters.
            </Text>
            {filtering && (
              <Text
                style={[styles.clear, { color: palette.accentText }]}
                dynamicTypeRamp="body"
                accessibilityRole="button"
                onPress={clear}
              >
                Clear Filters
              </Text>
            )}
          </View>
        )}
        {shown.onUnsure && results.length > 0 && (
          <View style={styles.unsure} pointerEvents={loading ? 'none' : 'auto'}>
            <Group footer="Adds the release as an unconfirmed pressing.">
              <Row title="Not Sure" tint onPress={() => select(results[0]!, shown.onUnsure)} />
            </Group>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: Color.ios.systemGroupedBackground,
  },
  content: {
    paddingBottom: 16,
  },
  note: {
    paddingTop: 4,
    paddingHorizontal: 32,
    paddingBottom: 7,
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
  },
  choice: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: 16,
  },
  pressed: {
    backgroundColor: Color.ios.systemGray5,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  catalog: {
    ...monoText,
    fontSize: 17,
    lineHeight: 22,
  },
  origin: {
    fontSize: 15,
    lineHeight: 20,
  },
  mark: {
    fontSize: 13,
    lineHeight: 18,
  },
  info: {
    minWidth: 44,
    paddingLeft: 10,
    paddingRight: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    paddingLeft: TEXT_EDGE,
    paddingRight: 16,
    paddingBottom: 10,
    rowGap: 6,
  },
  detailsLoading: {
    alignSelf: 'flex-start',
  },
  failed: {
    color: Color.ios.systemRed,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 32,
    rowGap: 12,
  },
  clear: {
    fontSize: 17,
    lineHeight: 22,
  },
  unsure: {
    marginTop: 22,
  },
});
