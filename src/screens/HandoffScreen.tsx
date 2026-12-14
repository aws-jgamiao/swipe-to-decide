import { StyleSheet, Text, View } from 'react-native';
import { Avatar, Button } from '../components/ui';
import { isYou, type Player } from '../game';
import { fonts, useTheme } from '../theme';

type Props = { player: Player; previous?: Player; first: boolean; onGo: () => void };

export function HandoffScreen({ player, previous, first, onGo }: Props) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <Avatar player={player} size={96} />
      <Text style={[styles.title, { color: t.ink }]} accessibilityRole="header">
        {first ? (isYou(player.name) ? 'You go first' : `${player.name} goes first`) : `Pass to ${player.name}`}
      </Text>
      <Text style={[styles.sub, { color: t.muted }]}>
        {first || !previous
          ? 'Swipe honestly. Nobody sees your picks until the end.'
          : `No peeking at what ${previous.name} picked.`}
      </Text>
      <Button label={isYou(player.name) ? "That's me, let's go" : `I'm ${player.name}, let's go`} onPress={onGo} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 480, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 12 },
  title: { fontFamily: fonts.title, fontSize: 46, lineHeight: 50, textAlign: 'center', marginTop: 8 },
  sub: { fontFamily: fonts.bold, fontSize: 16, textAlign: 'center', marginBottom: 12 },
});
