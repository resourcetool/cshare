import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DashboardScreen from '../screens/admin/DashboardScreen';
import WeekScreen from '../screens/admin/WeekScreen';
import PeopleScreen from '../screens/admin/PeopleScreen';
import SettingsScreen from '../screens/admin/SettingsScreen';
import PersonEditScreen from '../screens/admin/PersonEditScreen';
import TypeEditScreen from '../screens/admin/TypeEditScreen';
import GroupsScreen from '../screens/admin/GroupsScreen';
import GroupEditScreen from '../screens/admin/GroupEditScreen';
import EmergencyEmailScreen from '../screens/admin/EmergencyEmailScreen';
import CleaningScheduleScreen from '../screens/shared/CleaningScheduleScreen';
import ContactAdminScreen from '../screens/user/ContactAdminScreen';
import AssignmentDetailScreen from '../screens/shared/AssignmentDetailScreen';
import CantDoScreen from '../screens/shared/CantDoScreen';
import MyReportScreen from '../screens/shared/MyReportScreen';
import GroupReportScreen from '../screens/shared/GroupReportScreen';
import { AdminStackParams, AdminTabParams } from './types';
import { stackScreenOptions, tabScreenOptions } from './options';
import { useTheme } from '../context/ThemeContext';
import { tabIcon } from './TabIcon';

const Tab = createBottomTabNavigator<AdminTabParams>();
const Stack = createNativeStackNavigator<AdminStackParams>();

function AdminTabs() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator screenOptions={tabScreenOptions(palette, insets.bottom)}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'CSHARE', tabBarLabel: 'Dashboard', tabBarIcon: tabIcon('home') }} />
      <Tab.Screen name="Week" component={WeekScreen} options={{ title: 'Week', tabBarLabel: 'Week', tabBarIcon: tabIcon('calendar') }} />
      <Tab.Screen name="People" component={PeopleScreen} options={{ title: 'People', tabBarLabel: 'People', tabBarIcon: tabIcon('people') }} />
      <Tab.Screen name="Report" component={MyReportScreen} options={{ title: 'My Monthly Report', tabBarLabel: 'Report', tabBarIcon: tabIcon('report') }} />
      <Tab.Screen name="Cleaning" component={CleaningScheduleScreen} options={{ title: 'Kingdom Hall cleaning', tabBarLabel: 'Cleaning', tabBarIcon: tabIcon('calendar') }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings', tabBarLabel: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tab.Navigator>
  );
}

export default function AdminNavigator() {
  const { palette } = useTheme();
  return (
    <Stack.Navigator screenOptions={stackScreenOptions(palette)}>
      <Stack.Screen name="AdminTabs" component={AdminTabs} options={{ headerShown: false }} />
      <Stack.Screen name="PersonEdit" component={PersonEditScreen} options={{ title: 'Person' }} />
      <Stack.Screen name="TypeEdit" component={TypeEditScreen} options={{ title: 'Assignment type' }} />
      <Stack.Screen name="Groups" component={GroupsScreen} options={{ title: 'Ministry groups' }} />
      <Stack.Screen name="GroupEdit" component={GroupEditScreen} options={{ title: 'Group' }} />
      <Stack.Screen name="CleaningSchedule" component={CleaningScheduleScreen} options={{ title: 'Kingdom Hall cleaning' }} />
      <Stack.Screen name="EmergencyEmail" component={EmergencyEmailScreen} options={{ title: 'Emergency email' }} />
      <Stack.Screen name="AssignmentDetail" component={AssignmentDetailScreen} options={{ title: 'My assignment' }} />
      <Stack.Screen name="CantDo" component={CantDoScreen} options={{ title: "I can't do this" }} />
      <Stack.Screen name="ContactAdmin" component={ContactAdminScreen} options={{ title: 'Contact admin' }} />
      <Stack.Screen name="MyReport" component={MyReportScreen} options={{ title: 'My Monthly Report' }} />
      <Stack.Screen name="GroupReport" component={GroupReportScreen} options={{ title: 'Group Monthly Report' }} />
    </Stack.Navigator>
  );
}
