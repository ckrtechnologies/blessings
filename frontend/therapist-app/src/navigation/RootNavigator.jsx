import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import T01Splash from '@features/onboarding/screens/T01Splash';
import T03SetPassword from '@features/onboarding/screens/T03SetPassword';
import T09Profile from '@features/account/screens/T09Profile';
import T10ChangePassword from '@features/account/screens/T10ChangePassword';
import T15MyAttendance from '@features/staff/screens/T15MyAttendance';
import T08Leave from '@features/staff/screens/T08Leave';
import T18Messages from '@features/messages/screens/T18Messages';
import { useRegisterDeviceTokenMutation } from '@features/messages/api';
import { DrawerProvider } from '@shared/layout/DrawerContext';
import { pushToast } from '@store/toastSlice';
import { attachFcmListeners, registerTherapistFcm } from '../services/fcm';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import { stackScreenOptions } from './options';
import { ROUTES } from './routes';

const Root = createNativeStackNavigator();

function SplashWrapper() {
  return <T01Splash />;
}

export default function RootNavigator() {
  const dispatch = useDispatch();
  const { accessToken, mustChangePassword, bootstrapped, user } = useSelector((st) => st.auth);
  const [registerDeviceToken] = useRegisterDeviceTokenMutation();

  useEffect(() => {
    if (!accessToken || mustChangePassword || !user?.id) return undefined;
    const saveFn = (body) => registerDeviceToken(body).unwrap();
    registerTherapistFcm(saveFn);
    return attachFcmListeners({
      saveTokenFn: saveFn,
      onForegroundMessage: (msg) => {
        const title = msg?.notification?.title || 'New Message';
        const body = msg?.notification?.body || '';
        dispatch(pushToast({ message: `${title}: ${body}` }));
      },
    });
  }, [accessToken, mustChangePassword, user?.id, registerDeviceToken, dispatch]);

  if (!bootstrapped) {
    return (
      <Root.Navigator screenOptions={stackScreenOptions}>
        <Root.Screen name={ROUTES.T01_SPLASH} component={SplashWrapper} />
      </Root.Navigator>
    );
  }

  return (
    <DrawerProvider>
      <Root.Navigator screenOptions={stackScreenOptions}>
        {accessToken ? (
          mustChangePassword ? (
            <Root.Screen name={ROUTES.T03_SET_PASSWORD} component={T03SetPassword} />
          ) : (
            <>
              <Root.Screen name="MAIN_TABS" component={MainTabs} />
              <Root.Screen name={ROUTES.T09_PROFILE} component={T09Profile} />
              <Root.Screen name={ROUTES.T15_MY_ATTENDANCE} component={T15MyAttendance} />
              <Root.Screen name={ROUTES.T08_LEAVE} component={T08Leave} />
              <Root.Screen name={ROUTES.T10_CHANGE_PASSWORD} component={T10ChangePassword} />
              <Root.Screen name={ROUTES.T18_MESSAGES} component={T18Messages} />
            </>
          )
        ) : (
          <Root.Screen name="AUTH_STACK" component={AuthStack} />
        )}
      </Root.Navigator>
    </DrawerProvider>
  );
}
