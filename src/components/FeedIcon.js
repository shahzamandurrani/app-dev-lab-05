import React from 'react';
import { View } from 'react-native';

// The Feed tab's icon, drawn with plain Views so no icon library is needed.
// Props: color (the tab bar passes the active or inactive colour), size (24)
export default function FeedIcon({ color, size = 24 }) {
  const lineHeight = size * 0.15;
  const spacing = size * 0.15;

  return (
    <View style={{ width: size, height: size, justifyContent: 'center' }}>
      <View
        style={{
          width: '100%',
          height: lineHeight,
          backgroundColor: color,
          borderRadius: lineHeight / 2,
          marginBottom: spacing,
        }}
      />
      <View
        style={{
          width: '100%',
          height: lineHeight,
          backgroundColor: color,
          borderRadius: lineHeight / 2,
          marginBottom: spacing,
        }}
      />
      {/* Make the last line a bit shorter to look like text wrapping in a post */}
      <View
        style={{
          width: '70%',
          height: lineHeight,
          backgroundColor: color,
          borderRadius: lineHeight / 2,
        }}
      />
    </View>
  );
}