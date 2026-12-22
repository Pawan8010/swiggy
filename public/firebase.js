// Firebase initialisation (modular SDK v11, loaded as ES modules from the official CDN).
// The web config below is public by design — access is protected by Firebase Auth + Firestore security rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAnalytics, isSupported } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-analytics.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAWBJk0iBx2GNQHt_hzDRTn5P-mJbCoRmI',
  authDomain: 'food-for-hackathon.firebaseapp.com',
  projectId: 'food-for-hackathon',
  storageBucket: 'food-for-hackathon.firebasestorage.app',
  messagingSenderId: '876733418965',
  appId: '1:876733418965:web:301e693f6bba1c7e53815c',
  measurementId: 'G-0CYBL1QPJ8',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
auth.useDeviceLanguage();
export const db = getFirestore(app);

isSupported().then((ok) => { if (ok) getAnalytics(app); }).catch(() => {});
