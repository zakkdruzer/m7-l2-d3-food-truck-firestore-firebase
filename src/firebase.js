// Este módulo se encarga de:
// - Leer las variables de entorno (VITE_...)
// - Inicializar la app de Firebase UNA sola vez
// - Exportar la instancia de Firestore para el resto de la app

import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

// Configuración leída desde .env.local
// Cada campo viene con el prefijo VITE_ porque Vite solo expone esas variables al cliente.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
}

// initializeApp se debe ejecutar solo una vez en todo el ciclo de vida de la app.
// El sistema de módulos se asegura de que este archivo se evalúe una vez y
// luego reutilice la misma instancia.
const app = initializeApp(firebaseConfig)

// db es la instancia de Cloud Firestore que usaremos en los servicios.
export const db = getFirestore(app)