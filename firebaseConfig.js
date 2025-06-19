// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { initializeAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBl29WYX1LvCceYRm4QKJASd1QuyOm4uSo",
  authDomain: "tennis-courts-booking-app.firebaseapp.com",
  projectId: "tennis-courts-booking-app",
  storageBucket: "tennis-courts-booking-app.firebasestorage.app",
  messagingSenderId: "730750194412",
  appId: "1:730750194412:web:19e459f2bc9f0f90a64bc9",
  measurementId: "G-5DYT83043S"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app);