import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HomeScreen from '../screens/user/HomeScreen';
import MyWeekScreen from '../screens/user/MyWeekScreen';
import ContactAdminScreen from '../screens/user/ContactAdminScreen';
import ProfileScreen from '../screens/user/ProfileScreen';
import AssignmentDetailScreen from '../screens/shared/AssignmentDetailScreen';
import CantDoScreen from '../screens/shared/CantDoScreen';
import MyReportScreen from '../screens/shared/MyReportScreen';
import GroupReportScreen from '../screens/shared/GroupReportScreen';
import CleaningScheduleScreen from '../screens/shared/CleaningScheduleScreen';
import { UserStackParams, UserTabParams } from './types';
import { tabScreenOptions, stackScreenOptions } from './options';
import { useTheme } from '../context/ThemeContext';
import { tabIcon } from './TabIcon';

const Tab = createBottomTabNavigator<UserTabParams>();
const Stack = createNativeStackNavigator<UserStackParams>();

function UserTabs() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator screenOptions={tabScreenOptions(palette, insets.bottom)}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tab.Screen name="MyWeek" component={MyWeekScreen} options={{ title: 'Week', tabBarLabel: 'Week', tabBarIcon: tabIcon('calendar') }} />
      <Tab.Screen name="Report" component={MyReportScreen} options={{ title: 'My Monthly Report', tabBarLabel: 'Report', tabBarIcon: tabIcon('report') }} />
      <Tab.Screen name="Cleaning" component={CleaningScheduleScreen} options={{ title: 'Kingdom Hall cleaning', tabBarLabel: 'Cleaning', tabBarIcon: tabIcon('calendar') }} />
      <Tab.Screen name="Contact" component={ContactAdminScreen} options={{ title: 'Contact admin', tabBarLabel: 'Contact', tabBarIcon: tabIcon('phone') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Settings', tabBarLabel: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tab.Navigator>
  );
}

export default function UserNavigator() {
  const { palette } = useTheme();
  return (
    <Stack.Navigator screenOptions={stackScreenOptions(palette)}>
      <Stack.Screen name="UserTabs" component={UserTabs} options={{ headerShown: false }} />
      <Stack.Screen name="AssignmentDetail" component={AssignmentDetailScreen} options={{ title: 'Assignment' }} />
      <Stack.Screen name="CantDo" component={CantDoScreen} options={{ title: "I can't do this" }} />
      <Stack.Screen name="ContactAdmin" component={ContactAdminScreen} options={{ title: 'Contact admin' }} />
      <Stack.Screen name="MyReport" component={MyReportScreen} options={{ title: 'My Monthly Report' }} />
      <Stack.Screen name="CleaningSchedule" component={CleaningScheduleScreen} options={{ title: 'Kingdom Hall cleaning' }} />
      <Stack.Screen name="GroupReport" component={GroupReportScreen} options={{ title: 'Group Monthly Report' }} />
    </Stack.Navigator>
  );
}
