import * as firebase from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyD-tcWTwe7tTx9UYl7bxylGcdr81pzhluk",
  authDomain: "ifollowup-d1481.firebaseapp.com",
  databaseURL: "https://ifollowup-d1481-default-rtdb.firebaseio.com",
  projectId: "ifollowup-d1481",
  storageBucket: "ifollowup-d1481.firebasestorage.app",
  messagingSenderId: "724239268837",
  appId: "1:724239268837:web:51090b039ba68460aa0d0c"
};

const app = (firebase as any).initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);