/** The oval face guide drawn over the verification camera feed. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

/** The guide sits on the camera feed, so it is white in both themes. */
const GUIDE_IDLE = 'rgba(255, 255, 255, 0.55)';
const GUIDE_WIDTH = 224;
const GUIDE_HEIGHT = 300;

/**
 * An oval to put the face in, with the feed around it dimmed. Dashed while
 * the user lines up, solid in the brand color while counting down.
 */
export function FaceGuide({ counting, color }: { counting: boolean; color: string }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const cx = width / 2;
  const cy = height / 2;
  const rx = GUIDE_WIDTH / 2;
  const ry = GUIDE_HEIGHT / 2;
  // The frame with an oval hole in it (even-odd fill).
  const mask = `M0 0H${width}V${height}H0Z M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Path d={mask} fill="rgba(0, 0, 0, 0.45)" fillRule="evenodd" />
          <Ellipse
            cx={cx}
            cy={cy}
            rx={rx}
            ry={ry}
            fill="none"
            stroke={counting ? color : GUIDE_IDLE}
            strokeWidth={3.5}
            strokeDasharray={counting ? undefined : [10, 8]}
          />
        </Svg>
      )}
    </View>
  );
}
