import React from 'react';
import { Button, Divider, Host, HStack, Image, Menu, Text, Toggle } from '@expo/ui/swift-ui';
import { buttonStyle, font, foregroundStyle, lineLimit } from '@expo/ui/swift-ui/modifiers';
import { usePalette } from '../theme/palette';
import type { AlbumList } from '../types';

interface Props {
  lists: AlbumList[];
  selectedId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
}

/** The name of the chosen list, which opens a menu to choose another. */
export default function ListPicker({ lists, selectedId, onSelect, onNew }: Props) {
  const palette = usePalette();
  const name = lists.find((list) => list.id === selectedId)?.name ?? '';
  return (
    <Host fitContents alignment="trailing">
      <Menu
        modifiers={[buttonStyle('plain'), foregroundStyle(palette.accentText)]}
        label={
          <HStack spacing={4}>
            <Text modifiers={[font({ textStyle: 'body' }), lineLimit(1)]}>{name}</Text>
            <Image systemName="chevron.up.chevron.down" modifiers={[font({ textStyle: 'footnote' })]} />
          </HStack>
        }
      >
        {lists.map((list) => (
          <Toggle key={list.id} isOn={list.id === selectedId} onIsOnChange={() => onSelect(list.id)}>
            <Text>{list.name}</Text>
          </Toggle>
        ))}
        <Divider />
        <Button label="New List…" onPress={onNew} />
      </Menu>
    </Host>
  );
}
