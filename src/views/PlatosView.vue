<script setup lang="ts">
// Vista principal del panel del food truck.
// Aquí se maneja:
// - Lectura en tiempo real de la colección "platos".
// - Estados de cargando / error / vacío / con datos.
// - Formulario para crear platos.
// - Modal para editar platos existentes.

import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  suscribirPlatos,
  crearPlato,
  actualizarPlato,
  type Plato
} from '../services/platosService'

// --- Estado base de la carta ---

// Arreglo de platos que viene desde Firestore.
const platos = ref<Plato[]>([])

// Estados de UI para la carga inicial y los errores de lectura.
const cargando = ref(true)
const error = ref<string | null>(null)

// Filtro por categoría (la opción "todos" muestra todo).
const categoriaFiltro = ref<'todos' | Plato['categoria']>('todos')

// Referencia a la función que cierra la suscripción de Firestore.
let unsubscribe: (() => void) | null = null

onMounted(() => {
  // Se abre la suscripción cuando el componente se monta.
  unsubscribe = suscribirPlatos(
    nuevosPlatos => {
      platos.value = nuevosPlatos
      cargando.value = false
      error.value = null
    },
    err => {
      console.error(err)
      error.value = 'Ocurrió un problema al cargar la carta.'
      cargando.value = false
    }
  )
})

onUnmounted(() => {
  // Se cierra la suscripción cuando el componente se destruye
  // para evitar fugas de memoria y consumo extra de lecturas.
  if (unsubscribe) {
    unsubscribe()
  }
})

// Lista filtrada según la categoría seleccionada.
// Esto se usa en el v-for del template.
const platosFiltrados = computed(() => {
  if (categoriaFiltro.value === 'todos') {
    return platos.value
  }
  return platos.value.filter(plato => plato.categoria === categoriaFiltro.value)
})

// Contadores de platos totales y disponibles.
const totalPlatos = computed(() => platos.value.length)

const totalDisponibles = computed(
  () => platos.value.filter(p => p.disponible).length
)

// --- Formulario para crear plato (bloque 2) ---

const formNombre = ref('')
const formPrecio = ref('')
const formCategoria = ref<Plato['categoria'] | ''>('')

const creando = ref(false)
const formErrores = ref<{ nombre?: string; precio?: string; categoria?: string }>({})

// Validación antes de enviar a Firestore.
function validarFormulario() {
  const errores: typeof formErrores.value = {}

  if (!formNombre.value || formNombre.value.trim().length < 3) {
    errores.nombre = 'El nombre debe tener al menos 3 caracteres.'
  }

  const precioNumero = Number(formPrecio.value)
  if (Number.isNaN(precioNumero) || precioNumero <= 0) {
    errores.precio = 'El precio debe ser un número mayor que 0.'
  }

  if (!formCategoria.value) {
    errores.categoria = 'Debes seleccionar una categoría.'
  }

  formErrores.value = errores
  return Object.keys(errores).length === 0
}

async function handleCrearPlato() {
  if (!validarFormulario()) return

  try {
    creando.value = true

    await crearPlato({
      nombre: formNombre.value.trim(),
      precio: Number(formPrecio.value),
      categoria: formCategoria.value as Plato['categoria']
    })

    // Si todo sale bien, se limpia el formulario.
    formNombre.value = ''
    formPrecio.value = ''
    formCategoria.value = ''
  } catch (err) {
    console.error(err)
    // Aquí podrías mostrar un mensaje de error para el usuario.
  } finally {
    creando.value = false
  }
}

// --- Modal de edición de platos (bloque 3) ---

// Controla si el modal está visible.
const mostrarModalEdicion = ref(false)

// Plato que se está editando actualmente.
const platoEnEdicion = ref<Plato | null>(null)

// Copias independientes de los campos editables.
// Esto evita modificar la tarjeta mientras el usuario escribe.
const editNombre = ref('')
const editPrecio = ref('')
const editCategoria = ref<Plato['categoria'] | ''>('')

// Errores de validación dentro del modal.
const editErrores = ref<{ nombre?: string; precio?: string; categoria?: string }>({})

function abrirModal(plato: Plato) {
  // Guardamos el plato que se va a editar.
  platoEnEdicion.value = plato

  // Cargamos sus valores actuales en las copias del formulario de edición.
  editNombre.value = plato.nombre
  editPrecio.value = String(plato.precio)
  editCategoria.value = plato.categoria

  editErrores.value = {}
  mostrarModalEdicion.value = true
}

function cerrarModal() {
  mostrarModalEdicion.value = false
  platoEnEdicion.value = null
  editErrores.value = {}
}

// Validación específica para el formulario de edición.
function validarEdicion() {
  const errores: typeof editErrores.value = {}

  if (!editNombre.value || editNombre.value.trim().length < 3) {
    errores.nombre = 'El nombre debe tener al menos 3 caracteres.'
  }

  const precioNumero = Number(editPrecio.value)
  if (Number.isNaN(precioNumero) || precioNumero <= 0) {
    errores.precio = 'El precio debe ser un número mayor que 0.'
  }

  if (!editCategoria.value) {
    errores.categoria = 'Debes seleccionar una categoría.'
  }

  editErrores.value = errores
  return Object.keys(errores).length === 0
}

async function guardarCambios() {
  // Si no hay plato cargado, no hacemos nada.
  if (!platoEnEdicion.value || !platoEnEdicion.value.id) return
  if (!validarEdicion()) return

  try {
    await actualizarPlato(platoEnEdicion.value.id, {
      nombre: editNombre.value.trim(),
      precio: Number(editPrecio.value),
      categoria: editCategoria.value as Plato['categoria']
    })

    // La suscripción se encarga de reflejar los cambios en la lista.
    cerrarModal()
  } catch (err) {
    console.error(err)
    // Podrías mostrar un mensaje de error aquí si falla la actualización.
  }
}
</script>

<template>
  <section class="platos-view">
    <h1>Panel de carta del Food Truck</h1>

    <!-- Estado: cargando -->
    <p v-if="cargando">Cargando carta...</p>

    <!-- Estado: error -->
    <p v-else-if="error" class="error">
      {{ error }}
    </p>

    <!-- Estado principal cuando ya cargó sin error -->
    <div v-else>
      <!-- Resumen de la carta -->
      <div class="resumen">
        <p>Total de platos: {{ totalPlatos }}</p>
        <p>Disponibles: {{ totalDisponibles }}</p>
      </div>

      <!-- Filtro por categoría -->
      <label class="filtro">
        Filtrar por categoría:
        <select v-model="categoriaFiltro">
          <option value="todos">Todas</option>
          <option value="sandwich">Sandwich</option>
          <option value="acompanamiento">Acompañamiento</option>
          <option value="bebida">Bebida</option>
          <option value="postre">Postre</option>
        </select>
      </label>

      <!-- Estado: vacío con filtro aplicado -->
      <p v-if="platosFiltrados.length === 0">
        No hay platos para mostrar con el filtro actual.
      </p>

      <!-- Lista de platos -->
      <div v-else class="platos-grid">
        <article
          v-for="plato in platosFiltrados"
          :key="plato.id"
          class="plato-card"
          :class="{ 'plato-card--no-disponible': !plato.disponible }"
        >
          <header>
            <h2>{{ plato.nombre }}</h2>
            <p class="precio">
              {{
                plato.precio.toLocaleString('es-CL', {
                  style: 'currency',
                  currency: 'CLP'
                })
              }}
            </p>
          </header>

          <p class="categoria">Categoría: {{ plato.categoria }}</p>

          <p class="estado">
            Estado:
            <strong>
              {{ plato.disponible ? 'Disponible' : 'Agotado' }}
            </strong>
          </p>

          <!-- Botón para abrir el modal de edición -->
          <button class="btn" @click="abrirModal(plato)">
            Editar
          </button>
        </article>
      </div>

      <!-- Formulario para agregar plato nuevo -->
      <section class="formulario">
        <h2>Agregar nuevo plato</h2>

        <form @submit.prevent="handleCrearPlato">
          <div>
            <label for="nombre">Nombre</label>
            <input
              id="nombre"
              v-model="formNombre"
              type="text"
              placeholder="Ej: Sandwich de mechada"
            />
            <p v-if="formErrores.nombre" class="error">
              {{ formErrores.nombre }}
            </p>
          </div>

          <div>
            <label for="precio">Precio</label>
            <input
              id="precio"
              v-model="formPrecio"
              type="number"
              min="1"
              placeholder="Ej: 3500"
            />
            <p v-if="formErrores.precio" class="error">
              {{ formErrores.precio }}
            </p>
          </div>

          <div>
            <label for="categoria">Categoría</label>
            <select id="categoria" v-model="formCategoria">
              <option value="">Selecciona una categoría</option>
              <option value="sandwich">Sandwich</option>
              <option value="acompanamiento">Acompañamiento</option>
              <option value="bebida">Bebida</option>
              <option value="postre">Postre</option>
            </select>
            <p v-if="formErrores.categoria" class="error">
              {{ formErrores.categoria }}
            </p>
          </div>

          <button type="submit" :disabled="creando" class="btn">
            {{ creando ? 'Guardando...' : 'Agregar plato' }}
          </button>
        </form>
      </section>
    </div>

    <!-- Modal de edición -->
    <div v-if="mostrarModalEdicion" class="modal-backdrop">
      <div class="modal">
        <h2>Editar plato</h2>

        <form @submit.prevent="guardarCambios">
          <div>
            <label for="edit-nombre">Nombre</label>
            <input id="edit-nombre" v-model="editNombre" type="text" />
            <p v-if="editErrores.nombre" class="error">
              {{ editErrores.nombre }}
            </p>
          </div>

          <div>
            <label for="edit-precio">Precio</label>
            <input id="edit-precio" v-model="editPrecio" type="number" min="1" />
            <p v-if="editErrores.precio" class="error">
              {{ editErrores.precio }}
            </p>
          </div>

          <div>
            <label for="edit-categoria">Categoría</label>
            <select id="edit-categoria" v-model="editCategoria">
              <option value="">Selecciona una categoría</option>
              <option value="sandwich">Sandwich</option>
              <option value="acompanamiento">Acompañamiento</option>
              <option value="bebida">Bebida</option>
              <option value="postre">Postre</option>
            </select>
            <p v-if="editErrores.categoria" class="error">
              {{ editErrores.categoria }}
            </p>
          </div>

          <div class="modal-actions">
            <button type="submit" class="btn">
              Guardar cambios
            </button>
            <button type="button" class="btn btn-secundario" @click="cerrarModal">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.platos-view {
  max-width: 960px;
  margin: 0 auto;
  padding: 1.5rem;
}

.resumen {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}

.filtro {
  margin-bottom: 1rem;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.platos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.plato-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
  background: #fff;
}

.plato-card--no-disponible {
  opacity: 0.6;
  border-style: dashed;
}

.precio {
  font-weight: bold;
}

.error {
  color: #c0392b;
  font-size: 0.9rem;
}

.formulario {
  margin-top: 2rem;
  border-top: 1px solid #ddd;
  padding-top: 1rem;
}

.btn {
  margin-top: 0.5rem;
  padding: 0.4rem 0.8rem;
}

.btn-secundario {
  background: #eee;
}

/* Estilos del modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal {
  background: #fff;
  padding: 1.5rem;
  border-radius: 8px;
  max-width: 400px;
  width: 100%;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
}
</style>