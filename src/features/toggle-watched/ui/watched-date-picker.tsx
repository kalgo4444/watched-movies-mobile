import DateTimePicker from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform } from 'react-native';
import { formatDay, toIsoDay } from '@/shared/lib/date';
import { AppButton } from '@/shared/ui/button';

type WatchedDatePickerProps = {
	value: Date;
	onChange: (date: Date) => void;
};

/**
 * iOS: the compact native picker. Android's picker is a dialog that opens
 * as soon as it mounts, so a button showing the date mounts it on demand.
 */
export function WatchedDatePicker({ value, onChange }: WatchedDatePickerProps) {
	const [open, setOpen] = useState(false);
	const [today] = useState(() => new Date());

	if (Platform.OS === 'ios') {
		return (
			<DateTimePicker
				value={value}
				mode='date'
				maximumDate={today}
				onValueChange={(_event, date) => onChange(date)}
			/>
		);
	}

	return (
		<>
			<AppButton
				variant='outlined'
				label={formatDay(toIsoDay(value))}
				onPress={() => setOpen(true)}
			/>
			{open ? (
				<DateTimePicker
					value={value}
					mode='date'
					maximumDate={today}
					onValueChange={(_event, date) => {
						setOpen(false);
						onChange(date);
					}}
					onDismiss={() => setOpen(false)}
				/>
			) : null}
		</>
	);
}
