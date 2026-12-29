import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Button, Icon, Menu, TouchableRipple, useTheme } from 'react-native-paper';
import type { AppTheme } from '../theme';
import type { AlbumList } from '../types';

interface Props {
  label: string;
  onPress: () => void;
  lists: AlbumList[];
  onSelectList: (id: string) => void;
  onNewList: () => void;
  disabled?: boolean;
}

/** A button with a second part that opens a menu to choose the list. */
export default function SplitButton({ label, onPress, lists, onSelectList, onNewList, disabled }: Props) {
  const { colors } = useTheme<AppTheme>();
  const [open, setOpen] = useState(false);

  // Paper closes an open menu on back but doesn't consume the press
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  const fromMenu = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <View style={styles.buttons}>
      <Button mode="contained" disabled={disabled} onPress={onPress} style={styles.main} labelStyle={styles.label}>
        {label}
      </Button>
      <Menu
        visible={open}
        onDismiss={() => setOpen(false)}
        anchorPosition="bottom"
        statusBarHeight={0}
        contentStyle={styles.menu}
        anchor={
          <TouchableRipple
            borderless
            disabled={disabled}
            onPress={() => setOpen(true)}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole="button"
            accessibilityLabel="Choose list"
            accessibilityState={{ expanded: open, disabled }}
            style={[styles.trailing, { backgroundColor: disabled ? colors.surfaceDisabled : colors.primary }]}
          >
            <Icon source="chevron-down" size={22} color={disabled ? colors.onSurfaceDisabled : colors.onPrimary} />
          </TouchableRipple>
        }
      >
        {lists.map((list) => (
          <Menu.Item key={list.id} title={list.name} onPress={fromMenu(() => onSelectList(list.id))} />
        ))}
        <Menu.Item leadingIcon="plus" title="New list" onPress={fromMenu(onNewList)} />
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: {
    flexDirection: 'row',
    flexShrink: 1,
    columnGap: 2,
  },
  main: {
    flexShrink: 1,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  label: {
    flexShrink: 1,
    marginLeft: 20,
    marginRight: 16,
  },
  trailing: {
    flexGrow: 1,
    width: 48,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
  },
  menu: {
    borderRadius: 16,
  },
});
