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
  getDoc,
  increment
} from 'firebase/firestore'
import { db } from '../firebase'

// Tipo base de un plato según la guía.
export interface Plato {
  id?: string
  nombre: string
  precio: number
  categoria: 'sandwich' | 'acompanamiento' | 'bebida' | 'postre'
  disponible: boolean
  vecesPedido: number
  creadoEn?: any
}

// Referencia a la colección "platos".
const platosCollection = collection(db, 'platos')

// Lectura en tiempo real con suscripción.
export function suscribirPlatos(
  callback: (platos: Plato[]) => void,
  onError: (error: unknown) => void
) {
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

// Versión ingenua: leer, sumar y guardar (para probar condición de carrera).
export async function incrementarPedidoIngenuo(id: string) {
  const ref = doc(platosCollection, id)

  const snapshot = await getDoc(ref)
  if (!snapshot.exists()) return

  const data = snapshot.data() as Plato
  const nuevoTotal = (data.vecesPedido ?? 0) + 1

  await updateDoc(ref, { vecesPedido: nuevoTotal })
}

// Versión correcta: operación atómica en el servidor.
export async function incrementarPedidoAtomico(id: string) {
  const ref = doc(platosCollection, id)
  await updateDoc(ref, { vecesPedido: increment(1) })
}