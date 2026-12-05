import { Pressable } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
	cubicBezier,
	useReducedMotion,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

type PressableScaleProps = Omit<PressableProps, 'style'> & {
	style?: StyleProp<ViewStyle>;
};

/**
 * Pressable that shrinks and dims while held. The `:active` transition runs
 * natively, so pressing never re-renders React (safe in list cells).
 */
export function PressableScale({
	style,
	disabled,
	...props
}: PressableScaleProps) {
	const reduceMotion = useReducedMotion();

	return (
		<AnimatedPressable
			{...props}
			disabled={disabled}
			style={[
				style,
				{
					opacity: disabled ? 0.5 : { default: 1, ':active': 0.8 },
					transform: {
						default: [{ scale: 1 }],
						':active': [{ scale: disabled || reduceMotion ? 1 : 0.97 }],
					},
					transitionProperty: ['opacity', 'transform'],
					transitionDuration: 120,
					transitionTimingFunction: EASE_OUT,
				},
			]}
		/>
	);
}
