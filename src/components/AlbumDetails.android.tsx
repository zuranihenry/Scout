import React, { useState } from 'react';
import { Linking, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Button, Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';
import type { Album, TrackerEdition } from '../types';
import type { AppTheme } from '../theme';
import { groupBarcode } from '../services/barcode';
import { isUnofficial } from '../services/format';
import { TRACKERS, trackerStatus, type TrackerId } from '../services/gazelle';
import { UNOFFICIAL_RULE_URL, discogsReleaseUrl, requestUrl, torrentUrl } from '../services/links';
import { editionText, formatBounty, rowStatus, topRequest, trackerState } from '../services/status';
import { monoText, rowText } from '../theme/type';
import FormatBox from './FormatBox';
import StatusLine from './StatusLine';

const EDITIONS_SHOWN = 3;

interface Props {
  album: Album;
  trackers: TrackerId[];
  checking: TrackerId[];
  busy: boolean;
  choosing: boolean;
  onChoosePressing: (album: Album) => void;
  onCheck: (album: Album) => void;
}

export default function AlbumDetails({ album, trackers, checking, busy, choosing, onChoosePressing, onCheck }: Props) {
  const { colors } = useTheme<AppTheme>();
  const labelWidth = 65 * useWindowDimensions().fontScale;
  const muted = { color: colors.onSurfaceVariant };

  const values: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Year', value: album.year ? String(album.year) : '' },
    { label: 'Genre', value: album.genre.join(', ') },
    { label: 'Catalog #', value: album.catalogNumber, mono: true },
    { label: 'Format', value: album.format.join(', ') },
    { label: 'Barcode', value: groupBarcode(album.barcode), mono: true },
  ];

  return (
    <View style={styles.details}>
      <View style={styles.values}>
        {values.filter(({ value }) => value).map(({ label, value, mono }) => (
          <View key={label} style={styles.value}>
            <Text variant="bodyMedium" style={[muted, { minWidth: labelWidth }]}>{label}</Text>
            <Text variant="bodyMedium" style={[styles.fill, mono && monoText]}>{value}</Text>
          </View>
        ))}
      </View>
      <LinkRow title="Open on Discogs" url={discogsReleaseUrl(album.discogsId)} />
      {trackers.map((tracker) => (
        <TrackerSection
          key={tracker}
          tracker={tracker}
          album={album}
          checking={checking.includes(tracker)}
          busy={busy}
          onCheck={onCheck}
        />
      ))}
      {album.pressingConfirmed === false && (
        <View style={styles.row}>
          <Text variant="bodyMedium" style={styles.fill}>Pressing not confirmed</Text>
          <Button compact loading={choosing} disabled={busy || choosing} onPress={() => onChoosePressing(album)}>
            Choose pressing
          </Button>
        </View>
      )}
      {isUnofficial(album.format) && (
        <View style={styles.row}>
          <Text variant="bodyMedium" style={styles.fill}>Unofficial release</Text>
          {trackers.includes('red') && (
            <Button compact onPress={() => Linking.openURL(UNOFFICIAL_RULE_URL)}>Rule 2.1.16.3</Button>
          )}
        </View>
      )}
    </View>
  );
}

function LinkRow({ title, url, note, value }: { title: string; url: string; note?: string; value?: string }) {
  const { colors } = useTheme<AppTheme>();
  return (
    <TouchableRipple onPress={() => { Linking.openURL(url); }} accessibilityRole="link">
      <View style={styles.row}>
        <View style={styles.fill}>
          <Text variant="labelLarge" style={{ color: colors.primary }}>{title}</Text>
          {!!note && <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{note}</Text>}
        </View>
        {!!value && <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>{value}</Text>}
        <Icon source="open-in-new" size={20} color={colors.primary} />
      </View>
    </TouchableRipple>
  );
}

interface SectionProps {
  tracker: TrackerId;
  album: Album;
  checking: boolean;
  busy: boolean;
  onCheck: (album: Album) => void;
}

function TrackerSection({ tracker, album, checking, busy, onCheck }: SectionProps) {
  const { colors } = useTheme<AppTheme>();
  const { name } = TRACKERS[tracker];
  const status = trackerStatus(album, tracker);
  const state = trackerState(status, checking);
  const url = status && torrentUrl(tracker, status);
  const request = topRequest(status?.requests);

  return (
    <View style={styles.section}>
      <Text
        variant="labelMedium"
        accessibilityRole="header"
        style={[styles.inset, { color: colors.onSurfaceVariant }]}
      >
        This edition on {name}
      </Text>
      <View style={styles.status}>
        <StatusLine status={rowStatus([[tracker, state]], status?.requests ?? [])} wrap />
      </View>
      {!!status?.reported?.length && (
        <Text variant="bodySmall" style={[styles.inset, { color: colors.onSurfaceVariant }]}>
          {status.reported.join(', ')}
        </Text>
      )}
      {!!url && <LinkRow title={`Open on ${name}`} url={url} />}
      {request && (
        <LinkRow
          title="Request"
          url={requestUrl(tracker, request.requestId)}
          note={request.formatList}
          value={request.bounty > 0 ? formatBounty(request.bounty) : undefined}
        />
      )}
      {state === 'unk' && (
        <TouchableRipple onPress={() => onCheck(album)} disabled={busy} accessibilityRole="button">
          <View style={styles.row}>
            <Text variant="labelLarge" style={{ color: busy ? colors.onSurfaceDisabled : colors.primary }}>
              Check now
            </Text>
          </View>
        </TouchableRipple>
      )}
      {!!status?.otherEditionCount && (
        <OtherEditions name={name} count={status.otherEditionCount} editions={status.editions ?? []} url={url} />
      )}
    </View>
  );
}

interface EditionsProps {
  name: string;
  count: number;
  editions: TrackerEdition[];
  url?: string | null;
}

function OtherEditions({ name, count, editions, url }: EditionsProps) {
  const { colors } = useTheme<AppTheme>();
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const muted = { color: colors.onSurfaceVariant };
  const title = `${count} other edition${count !== 1 ? 's' : ''}`;

  // Statuses saved before the editions were kept only have the count
  if (editions.length === 0) {
    return url ? <LinkRow title={title} url={url} /> : (
      <View style={styles.row}>
        <Text variant="labelLarge" style={muted}>{title}</Text>
      </View>
    );
  }

  const shown = showAll ? editions : editions.slice(0, EDITIONS_SHOWN);
  const rest = count - editions.length;
  const more = `${rest} more on ${name}`;

  return (
    <>
      <TouchableRipple
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={styles.row}>
          <Icon source="album" size={20} color={colors.onSurfaceVariant} />
          <Text variant="labelLarge" style={styles.fill}>{title}</Text>
          <Icon source={open ? 'chevron-up' : 'chevron-down'} size={24} color={colors.onSurfaceVariant} />
        </View>
      </TouchableRipple>
      {open && (
        <View style={styles.editions}>
          {shown.map((edition, index) => {
            const { head, catalog, media, formats } = editionText(edition);
            return (
              <View key={index} style={styles.edition}>
                <View style={styles.editionHead}>
                  <Text variant="bodyMedium" style={styles.shrink}>{head}</Text>
                  {!!catalog && <Text style={[rowText, monoText, styles.shrink, muted]}>{catalog}</Text>}
                </View>
                <View style={styles.editionFormats}>
                  <FormatBox label={media} />
                  <Text variant="bodySmall" style={[styles.shrink, muted]}>{formats}</Text>
                </View>
              </View>
            );
          })}
          {shown.length < editions.length ? (
            <TouchableRipple onPress={() => setShowAll(true)} accessibilityRole="button">
              <View style={styles.row}>
                <Text variant="labelLarge" style={{ color: colors.primary }}>Show all {editions.length}</Text>
              </View>
            </TouchableRipple>
          ) : rest > 0 && (
            url ? <LinkRow title={more} url={url} /> : (
              <View style={styles.row}>
                <Text variant="bodySmall" style={muted}>{more}</Text>
              </View>
            )
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  details: {
    paddingBottom: 8,
  },
  values: {
    paddingHorizontal: 16,
    rowGap: 2,
  },
  value: {
    flexDirection: 'row',
    columnGap: 12,
  },
  fill: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  section: {
    paddingTop: 8,
  },
  inset: {
    paddingHorizontal: 16,
  },
  status: {
    minHeight: 28,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  editions: {
    paddingLeft: 32,
  },
  edition: {
    minHeight: 41,
    paddingHorizontal: 16,
  },
  editionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 4,
  },
  editionFormats: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
  },
});
