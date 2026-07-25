import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getInitials, getAvatarColor } from '@/utils/helpers';

interface AvatarProps {
  name: string;
  photoUri?: string;
  size?: number;
}

export function Avatar({ name, photoUri, size = 44 }: AvatarProps) {
  const bg = getAvatarColor(name);
  const initials = getInitials(name);
  const fontSize = Math.round(size * 0.36);

  if (photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
      />
    );
  }

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
  },
  image: {
    resizeMode: 'cover',
  },
});
