import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeFirestore, type Firestore } from "firebase/firestore";

const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

/**
 * Modo demonstração: sem credenciais do Firebase (ou com VITE_MODO_DEMO=true)
 * o projeto roda com dados de exemplo guardados só neste navegador.
 */
export const MODO_DEMO = env.VITE_MODO_DEMO === "true" || !firebaseConfig.apiKey || !firebaseConfig.projectId;

let app: FirebaseApp | null = null;
let fs: Firestore | null = null;

export function obterApp(): FirebaseApp {
  if (!app) app = initializeApp(firebaseConfig as Record<string, string>);
  return app;
}

export function obterFirestore(): Firestore {
  if (!fs) fs = initializeFirestore(obterApp(), { ignoreUndefinedProperties: true });
  return fs;
}
