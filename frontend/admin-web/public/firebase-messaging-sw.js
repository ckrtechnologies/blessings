/* global importScripts, firebase */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyBJQcQ8PzRGouHHD0YKIKfijaSzE9ADppc',
  authDomain: 'blessings-54c98.firebaseapp.com',
  projectId: 'blessings-54c98',
  storageBucket: 'blessings-54c98.firebasestorage.app',
  messagingSenderId: '615562813487',
  appId: '1:615562813487:web:370d9ac5752cd62b6666da',
});

const messaging = firebase.messaging();
messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || 'Blessings Super Admin';
  const options = {
    body: payload?.notification?.body || 'New message received',
    icon: '/admin/icon-32x32.png',
    data: payload?.data || {},
  };
  self.registration.showNotification(title, options);
});
