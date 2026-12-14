import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { AVATAR_COLORS } from '../decks';
import type { Player } from '../game';
import { fonts, useTheme } from '../theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', disabled, style }: ButtonProps) {
  const t = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        primary ? { backgroundColor: t.ink } : { borderWidth: 2.5, borderColor: t.ink },
        (pressed || disabled) && { opacity: 0.7 },
        style,
      ]}
    >
      <Text style={[styles.btnText, { color: primary ? t.bg : t.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Avatar({ player, size = 34, ring }: { player: Player; size?: number; ring?: string }) {
  return (
    <View
      accessibilityLabel={player.name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: AVATAR_COLORS[player.id % AVATAR_COLORS.length],
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}
    >
      <Text style={{ color: '#fffaf0', fontFamily: fonts.title, fontSize: size * 0.44 }}>
        {player.name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontFamily: fonts.black, fontSize: 17 },
});
