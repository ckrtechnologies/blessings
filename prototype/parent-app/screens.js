// Screen registry in flow order (sidebar order = prev/next order). One screen per file.
import P01Splash, { meta as m01 } from './features/onboarding/screens/P01Splash';
import P02Login, { meta as m02 } from './features/onboarding/screens/P02Login';
import P03SetPassword, { meta as m03 } from './features/onboarding/screens/P03SetPassword';
import P27GuestSignup, { meta as m27 } from './features/onboarding/screens/P27GuestSignup';
import P29GuestEnquiry, { meta as m29 } from './features/account/screens/P29GuestEnquiry';
import P04Home, { meta as m04 } from './features/home/screens/P04Home';
import P05Fees, { meta as m05 } from './features/fees/screens/P05Fees';
import P06Pay, { meta as m06 } from './features/fees/screens/P06Pay';
import P07PaySuccess, { meta as m07 } from './features/fees/screens/P07PaySuccess';
import P08PayFailed, { meta as m08 } from './features/fees/screens/P08PayFailed';
import P09PayPending, { meta as m09 } from './features/fees/screens/P09PayPending';
import P10Receipts, { meta as m10 } from './features/receipts/screens/P10Receipts';
import P11ReceiptDetail, { meta as m11 } from './features/receipts/screens/P11ReceiptDetail';
import P12Attendance, { meta as m12 } from './features/attendance/screens/P12Attendance';
import P13ChildProfile, { meta as m13 } from './features/account/screens/P13ChildProfile';
import P14ChangePassword, { meta as m14 } from './features/account/screens/P14ChangePassword';
import P15Help, { meta as m15 } from './features/account/screens/P15Help';
import P18Learn, { meta as m18 } from './features/learn/screens/P18Learn';
import P19VideoPlayer, { meta as m19 } from './features/learn/screens/P19VideoPlayer';
import P24PayQr, { meta as m24 } from './features/fees/screens/P24PayQr';
import P25QrPayments, { meta as m25 } from './features/fees/screens/P25QrPayments';
import P22Sessions, { meta as m22 } from './features/attendance/screens/P22Sessions';
import P30BookPtm, { meta as m30 } from './features/attendance/screens/P30BookPtm';
import P23Notifications, { meta as m23 } from './features/home/screens/P23Notifications';

export default [
  [P01Splash, m01], [P02Login, m02], [P03SetPassword, m03], [P27GuestSignup, m27], [P04Home, m04], [P05Fees, m05], [P06Pay, m06], [P24PayQr, m24], [P25QrPayments, m25],
  [P07PaySuccess, m07], [P08PayFailed, m08], [P09PayPending, m09], [P10Receipts, m10], [P11ReceiptDetail, m11],
  [P12Attendance, m12], [P13ChildProfile, m13], [P29GuestEnquiry, m29], [P14ChangePassword, m14], [P15Help, m15],
  [P22Sessions, m22], [P30BookPtm, m30], [P23Notifications, m23], [P18Learn, m18], [P19VideoPlayer, m19],
].map(([Component, meta]) => ({ Component, meta }));
