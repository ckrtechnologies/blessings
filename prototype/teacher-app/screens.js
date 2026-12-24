import T01Splash, { meta as m01 } from './features/onboarding/screens/T01Splash';
import T02Login, { meta as m02 } from './features/onboarding/screens/T02Login';
import T03SetPassword, { meta as m03 } from './features/onboarding/screens/T03SetPassword';
import T04Home, { meta as m04 } from './features/home/screens/T04Home';
import T05StudentDetail, { meta as m05 } from './features/students/screens/T05StudentDetail';
import T06MarkAttendance, { meta as m06 } from './features/attendance/screens/T06MarkAttendance';
import T07MonthLog, { meta as m07 } from './features/attendance/screens/T07MonthLog';
import T08Leave, { meta as m08 } from './features/staff/screens/T08Leave';
import T09Profile, { meta as m09 } from './features/account/screens/T09Profile';
import T10ChangePassword, { meta as m10 } from './features/account/screens/T10ChangePassword';
import T14Today, { meta as m14 } from './features/today/screens/T14Today';
import T15MyAttendance, { meta as m15 } from './features/staff/screens/T15MyAttendance';
import T16Learn, { meta as m16 } from './features/learn/screens/T16Learn';
import T17VideoPlayer, { meta as m17 } from './features/learn/screens/T17VideoPlayer';

export default [[T01Splash, m01], [T02Login, m02], [T03SetPassword, m03], [T04Home, m04], [T05StudentDetail, m05], [T06MarkAttendance, m06], [T07MonthLog, m07], [T08Leave, m08], [T09Profile, m09], [T10ChangePassword, m10], [T14Today, m14], [T15MyAttendance, m15], [T16Learn, m16], [T17VideoPlayer, m17]]
  .map(([Component, meta]) => ({ Component, meta }));
