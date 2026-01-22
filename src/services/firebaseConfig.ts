import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBFHmZQixwZyyZ3YwLKpPCAbvL1F22Osj8",
  authDomain: "geocheck-9dd82.firebaseapp.com",
  projectId: "geocheck-9dd82",
  storageBucket: "geocheck-9dd82.firebasestorage.app",
  messagingSenderId: "381348114926",
  appId: "1:381348114926:web:c8395c232c65a300b39eff"
};

// Inicializamos la App
const app = initializeApp(firebaseConfig);

// Exportamos las herramientas para usarlas en tus componentes
export const auth = getAuth(app);
export const db = getFirestore(app);