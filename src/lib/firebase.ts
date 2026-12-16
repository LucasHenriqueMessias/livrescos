import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseEnv = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const missingVariables = Object.entries(firebaseEnv)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingVariables.length > 0) {
  throw new Error(
    `[livrescos] Configuração do Firebase incompleta. Variáveis ausentes: ${missingVariables.join(
      ", ",
    )}. Copie .env.example para .env.local e preencha os valores do console do Firebase.`,
  );
}

const firebaseConfig = {
  apiKey: firebaseEnv.apiKey as string,
  authDomain: firebaseEnv.authDomain as string,
  projectId: firebaseEnv.projectId as string,
  messagingSenderId: firebaseEnv.messagingSenderId as string,
  appId: firebaseEnv.appId as string,
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const firebaseApp = app;
export const auth = getAuth(app);
export const db = getFirestore(app);
