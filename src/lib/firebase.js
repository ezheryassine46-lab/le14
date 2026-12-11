import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyAcRW0IXK1kDnUtqdaiwY3T-y3RbubdY-k',
  authDomain: 'cafe-le-14.firebaseapp.com',
  databaseURL: 'https://cafe-le-14-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'cafe-le-14',
  storageBucket: 'cafe-le-14.firebasestorage.app',
  messagingSenderId: '734248805048',
  appId: '1:734248805048:web:0acc27a05352c5cbab8a4d',
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
