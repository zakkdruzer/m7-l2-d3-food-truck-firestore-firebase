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
  serverTimestamp,
  getDoc,         // ⬅ necesario para versión ingenua del contador
  increment       // ⬅ necesario para versión atómica del contador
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
  // Esta combinación exige un índice compuesto en Firestore.
  const q = query(platosCollection, orderBy('categoria'), orderBy('precio'))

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
      onError(error)
    }
  )

  return unsubscribe
}

// Crear un nuevo plato (CREATE).
export async function crearPlato(payload: {
  nombre: string
  precio: number
  categoria: Plato['categoria']
}) {
  const precioNumero = Number(payload.precio)

  const docData: Omit<Plato, 'id'> = {
    nombre: payload.nombre,
    precio: precioNumero,
    categoria: payload.categoria,
    disponible: true,
    vecesPedido: 0,
    creadoEn: serverTimestamp()
  }

  const docRef = await addDoc(platosCollection, docData)
  return docRef.id
}

// Actualizar un plato existente (UPDATE parcial).
export async function actualizarPlato(
  id: string,
  cambios: Partial<Omit<Plato, 'id' | 'vecesPedido' | 'creadoEn'>>
) {
  const ref = doc(platosCollection, id)
  return updateDoc(ref, cambios)
}

// Eliminar un plato (DELETE físico).
export async function eliminarPlato(id: string) {
  const ref = doc(platosCollection, id)
  return deleteDoc(ref)
}

// Versión ingenua: leer, sumar y guardar.
// Esta versión se usa solo para demostrar la condición de carrera.
export async function incrementarPedidoIngenuo(id: string) {
  const ref = doc(platosCollection, id)

  // 1. Leer el documento actual.
  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return

  const data = snapshot.data() as Plato

  // 2. Calcular el nuevo valor en el cliente.
  const nuevoTotal = (data.vecesPedido ?? 0) + 1

  // 3. Guardar el nuevo valor.
  await updateDoc(ref, { vecesPedido: nuevoTotal })
}

// Versión correcta: operación atómica en el servidor.
// Esta se quedará como la versión final del ejercicio.
export async function incrementarPedidoAtomico(id: string) {
  const ref = doc(platosCollection, id)

  // increment(1) le dice al servidor: "súmale 1 a lo que sea que haya",
  // sin necesidad de leer primero y sin dejar espacio a condiciones de carrera.
  await updateDoc(ref, { vecesPedido: increment(1) })
}