import { NativeTabs } from 'expo-router/native-tabs';

export default function TabsLayout() {
	return (
		<NativeTabs>
			<NativeTabs.Trigger name='movies'>
				<NativeTabs.Trigger.Icon sf='film' md='movie' />
				<NativeTabs.Trigger.Label>Movies</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name='search' role='search'>
				<NativeTabs.Trigger.Icon sf='magnifyingglass' md='search' />
				<NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
