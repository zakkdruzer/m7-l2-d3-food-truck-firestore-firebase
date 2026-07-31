// Este servicio define todas las operaciones sobre la colección "platos".
// Aquí se hace la interacción directa con Firestore (CRUD + suscripción).

import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore'
import { db } from '../firebase'

// Tipo base de un plato según la guía.
export interface Plato {
  id?: string // Se añade al leer desde Firestore.
  nombre: string
  precio: number
  categoria: 'sandwich' | 'acompanamiento' | 'bebida' | 'postre'
  disponible: boolean
  vecesPedido: number
  creadoEn?: any // Firestore Timestamp; lo dejamos genérico.
}

// Referencia a la colección "platos".
// Firestore crea la colección automáticamente cuando insertas el primer documento.
const platosCollection = collection(db, 'platos')

// Suscripción en vivo a la colección (lectura en tiempo real).
// Devuelve una función de limpieza para cerrar la suscripción.
export function suscribirPlatos(
  callback: (platos: Plato[]) => void,
  onError: (error: unknown) => void
) {
  // Se arma una query que ordena por categoría y luego por precio.
  // Esta combinación puede exigir un índice compuesto en Firestore.
  const q = query(platosCollection, orderBy('categoria'), orderBy('precio'))

  // onSnapshot deja un canal abierto y llama a callback cada vez que hay cambios.
  const unsubscribe = onSnapshot(
    q,
    snapshot => {
      const resultados: Plato[] = []

      snapshot.forEach(docSnap => {
        const data = docSnap.data() as Omit<Plato, 'id'>
        resultados.push({
          id: docSnap.id,
          ...data
        })
      })

      callback(resultados)
    },
    error => {
      // Si ocurre algún error (reglas, red, etc.) se delega al callback de error.
      onError(error)
    }
  )

  // Se retorna la función que cierra la suscripción; se debe usar en onUnmounted
  // para evitar fugas de memoria y consumo extra de cuota.
  return unsubscribe
}

// Crear un nuevo plato (CREATE).
export async function crearPlato(payload: {
  nombre: string
  precio: number
  categoria: Plato['categoria']
}) {
  // Se asegura que el precio sea numérico antes de guardar.
  const precioNumero = Number(payload.precio)

  // Documento base con campos adicionales definidos por la guía.
  const docData: Omit<Plato, 'id'> = {
    nombre: payload.nombre,
    precio: precioNumero,
    categoria: payload.categoria,
    disponible: true, // Nace disponible.
    vecesPedido: 0, // Empieza en 0.
    // serverTimestamp delega la hora al servidor de Firestore, no al reloj del cliente.
    creadoEn: serverTimestamp()
  }

  // addDoc crea el documento y Firestore genera el ID automáticamente.
  const docRef = await addDoc(platosCollection, docData)
  return docRef.id
}

// Actualizar un plato existente (UPDATE parcial).
export async function actualizarPlato(
  id: string,
  cambios: Partial<Omit<Plato, 'id' | 'vecesPedido' | 'creadoEn'>>
) {
  // doc construye la referencia al documento específico.
  const ref = doc(platosCollection, id)

  // updateDoc solo toca las claves que se pasan en "cambios".
  // El resto del documento queda intacto (no se borra vecesPedido ni creadoEn).
  return updateDoc(ref, cambios)
}

// Eliminar un plato (DELETE físico).
export async function eliminarPlato(id: string) {
  const ref = doc(platosCollection, id)
  return deleteDoc(ref)
}