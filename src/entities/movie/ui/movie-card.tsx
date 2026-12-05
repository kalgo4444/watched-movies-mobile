import { Image } from 'expo-image';
import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from '@/shared/ui/pressable-scale';
import { RatingBadge } from '@/shared/ui/rating-badge';
import { radius, spacing, useThemeColors } from '@/shared/ui/theme';
import type { MoviePreview } from '../model/types';
import { tmdbImageUrl } from '../lib/image-url';
import { releaseYear } from '../lib/release-year';

type MovieCardProps = {
	movie: MoviePreview;
	/** Extra info under the title (e.g. my rating + watched date). */
	details?: ReactNode;
	/** Interactive element rendered outside the link (e.g. WatchedButton). */
	action?: ReactNode;
};

export function MovieCard({ movie, details, action }: MovieCardProps) {
	const colors = useThemeColors();
	const {
		id,
		title,
		poster_path: posterPath,
		vote_average: voteAverage,
	} = movie;
	const year = releaseYear(movie.release_date);
	const poster = tmdbImageUrl(posterPath, 'w342');

	return (
		<View style={[styles.card, { backgroundColor: colors.card }]}>
			<Link
				href={{ pathname: '/movie/[id]', params: { id: String(id) } }}
				asChild
			>
				<Link.Trigger>
					<PressableScale style={styles.link}>
						<View style={[styles.poster, { backgroundColor: colors.border }]}>
							{poster ? (
								<Image
									source={poster}
									style={StyleSheet.absoluteFill}
									contentFit='cover'
									cachePolicy='memory-disk'
									// List cells are recycled: never flash the previous movie's poster.
									recyclingKey={posterPath}
									transition={150}
									accessibilityLabel={title}
								/>
							) : null}
							{voteAverage ? (
								<View style={styles.badge}>
									<RatingBadge value={voteAverage} variant='overlay' />
								</View>
							) : null}
						</View>
						<View style={styles.body}>
							<Text
								numberOfLines={2}
								style={[styles.title, { color: colors.text }]}
							>
								{title}
							</Text>
							{year ? (
								<Text style={[styles.year, { color: colors.secondaryText }]}>
									{year}
								</Text>
							) : null}
							{details}
						</View>
					</PressableScale>
				</Link.Trigger>
				{/* iOS: long-press peeks at the movie screen. */}
				<Link.Preview />
			</Link>
			{action ? <View style={styles.action}>{action}</View> : null}
		</View>
	);
}

const styles = StyleSheet.create({
	card: {
		flex: 1,
		overflow: 'hidden',
		borderRadius: radius.md,
		borderCurve: 'continuous',
	},
	link: { flex: 1 },
	poster: { aspectRatio: 2 / 3 },
	badge: { position: 'absolute', top: spacing.sm, left: spacing.sm },
	body: { gap: 2, padding: 10 },
	title: { fontSize: 15, fontWeight: '600' },
	year: { fontSize: 13 },
	action: { paddingHorizontal: 10, paddingBottom: 10 },
});
