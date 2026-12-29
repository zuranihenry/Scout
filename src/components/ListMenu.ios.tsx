import React from 'react';
import { useWindowDimensions } from 'react-native';
import { Color } from 'expo-router';
import { Button, Divider, Host, HStack, Image, Menu, Text, Toggle } from '@expo/ui/swift-ui';
import {
  background,
  buttonStyle,
  disabled as disabledModifier,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import type { AlbumList } from '../types';

function countLabel(count: number) {
  if (count === 0) return 'No releases';
  return `${count} release${count !== 1 ? 's' : ''}`;
}

interface Props {
  lists: AlbumList[];
  counts: Record<string, number>;
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  disabled?: boolean;
}

/** The title of the collection, which opens a menu to switch lists. */
export default function ListMenu({ lists, counts, activeId, onSelect, onNew, disabled }: Props) {
  const { width } = useWindowDimensions();
  const name = lists.find((list) => list.id === activeId)?.name ?? '';
  return (
    // The navigation bar misplaces a title that changes its size, so it always takes the room next to the buttons
    <Host alignment="trailing" style={{ width: Math.min(width - 200, 240), height: 44 }}>
      <Menu
        modifiers={[buttonStyle('plain'), disabledModifier(!!disabled)]}
        label={
          <HStack spacing={5}>
            <Text modifiers={[font({ textStyle: 'headline' }), lineLimit(1)]}>{name}</Text>
            <Image
              systemName="chevron.down"
              modifiers={[
                font({ size: 11, weight: 'semibold' }),
                foregroundStyle({ type: 'hierarchical', style: 'secondary' }),
                frame({ width: 20, height: 20 }),
                background(Color.ios.secondarySystemFill, shapes.circle()),
              ]}
            />
          </HStack>
        }
      >
        {lists.map((list) => (
          <Toggle key={list.id} isOn={list.id === activeId} onIsOnChange={() => onSelect(list.id)}>
            <Text>{list.name}</Text>
            <Text>{countLabel(counts[list.id] ?? 0)}</Text>
          </Toggle>
        ))}
        <Divider />
        <Button label="New List…" onPress={onNew} />
      </Menu>
    </Host>
  );
}
