import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import TabBar from './components/TabBar';
import { stackScreenOptions } from './options';
import { ROUTES, TABS } from './routes';
import T14Today from '@features/today/screens/T14Today';
import T06MarkAttendance from '@features/attendance/screens/T06MarkAttendance';
import T04MyStudents from '@features/students/screens/T04MyStudents';
import T05StudentDetail from '@features/students/screens/T05StudentDetail';
import T07MonthLog from '@features/attendance/screens/T07MonthLog';
import T15MyAttendance from '@features/staff/screens/T15MyAttendance';
import T08Leave from '@features/staff/screens/T08Leave';
import T09Profile from '@features/account/screens/T09Profile';
import T10ChangePassword from '@features/account/screens/T10ChangePassword';
import T16Learn from '@features/learn/screens/T16Learn';
import T17VideoPlayer from '@features/learn/screens/T17VideoPlayer';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TodayStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.T14_TODAY} component={T14Today} />
      <Stack.Screen name={ROUTES.T06_MARK_ATTENDANCE} component={T06MarkAttendance} />
      <Stack.Screen name={ROUTES.T05_STUDENT_DETAIL} component={T05StudentDetail} />
    </Stack.Navigator>
  );
}

function StudentsStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.T04_MY_STUDENTS} component={T04MyStudents} />
      <Stack.Screen name={ROUTES.T05_STUDENT_DETAIL} component={T05StudentDetail} />
    </Stack.Navigator>
  );
}

function LogStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.T07_MONTH_LOG} component={T07MonthLog} />
    </Stack.Navigator>
  );
}

function LearnStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.T16_LEARN} component={T16Learn} />
      <Stack.Screen name={ROUTES.T17_VIDEO_PLAYER} component={T17VideoPlayer} />
    </Stack.Navigator>
  );
}

function ProfileStack() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name={ROUTES.T09_PROFILE} component={T09Profile} />
      <Stack.Screen name={ROUTES.T15_MY_ATTENDANCE} component={T15MyAttendance} />
      <Stack.Screen name={ROUTES.T08_LEAVE} component={T08Leave} />
      <Stack.Screen name={ROUTES.T10_CHANGE_PASSWORD} component={T10ChangePassword} />
    </Stack.Navigator>
  );
}

const ROOT_ROUTES = new Set([
  ROUTES.T14_TODAY,
  ROUTES.T04_MY_STUDENTS,
  ROUTES.T07_MONTH_LOG,
  ROUTES.T16_LEARN,
  ROUTES.T09_PROFILE,
]);

function hideTabBarOnDetail(route) {
  const focused = getFocusedRouteNameFromRoute(route);
  if (focused && !ROOT_ROUTES.has(focused)) {
    return { tabBarStyle: { display: 'none' } };
  }
  return {};
}

function renderTabBar(props) {
  return <TabBar {...props} />;
}

export default function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={renderTabBar}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name={TABS.TODAY} component={TodayStack} options={({ route }) => hideTabBarOnDetail(route)} />
      <Tab.Screen name={TABS.STUDENTS} component={StudentsStack} options={({ route }) => hideTabBarOnDetail(route)} />
      <Tab.Screen name={TABS.LOG} component={LogStack} options={({ route }) => hideTabBarOnDetail(route)} />
      <Tab.Screen name={TABS.LEARN} component={LearnStack} options={({ route }) => hideTabBarOnDetail(route)} />
      <Tab.Screen name={TABS.PROFILE} component={ProfileStack} options={({ route }) => hideTabBarOnDetail(route)} />
    </Tab.Navigator>
  );
}
