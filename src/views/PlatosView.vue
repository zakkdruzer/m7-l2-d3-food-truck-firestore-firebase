<script setup lang="ts">
// Vista principal del panel del food truck.

// Maneja:
// - Lectura en tiempo real de la colección "platos".
// - Estados de cargando / error / vacío / con datos.
// - Formulario para crear platos.
// - Modal para editar platos.
// - Botón para eliminar platos.
// - Botón "1 pedido" con contador atómico.
// - Buscador por nombre.

import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  suscribirPlatos,
  crearPlato,
  actualizarPlato,
  eliminarPlato,
  incrementarPedidoAtomico,
  type Plato
} from '../services/platosService'

// --- Estado base de la carta ---

const platos = ref<Plato[]>([])
const cargando = ref(true)
const error = ref<string | null>(null)

const categoriaFiltro = ref<'todos' | Plato['categoria']>('todos')
const terminoBusqueda = ref('')

let unsubscribe: (() => void) | null = null

onMounted(() => {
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
  if (unsubscribe) {
    unsubscribe()
  }
})

// Filtro por categoría + buscador por nombre.
const platosFiltrados = computed(() => {
  let base = platos.value

  if (categoriaFiltro.value !== 'todos') {
    base = base.filter(plato => plato.categoria === categoriaFiltro.value)
  }

  if (terminoBusqueda.value.trim()) {
    const texto = terminoBusqueda.value.trim().toLowerCase()
    base = base.filter(plato =>
      plato.nombre.toLowerCase().includes(texto)
    )
  }

  return base
})

const totalPlatos = computed(() => platos.value.length)
const totalDisponibles = computed(
  () => platos.value.filter(p => p.disponible).length
)

// --- Formulario para crear plato ---

const formNombre = ref('')
const formPrecio = ref('')
const formCategoria = ref<Plato['categoria'] | ''>('')

const creando = ref(false)
const formErrores = ref<{ nombre?: string; precio?: string; categoria?: string }>({})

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

    formNombre.value = ''
    formPrecio.value = ''
    formCategoria.value = ''
  } catch (err) {
    console.error(err)
  } finally {
    creando.value = false
  }
}

// --- Modal de edición ---

const mostrarModalEdicion = ref(false)
const platoEnEdicion = ref<Plato | null>(null)

const editNombre = ref('')
const editPrecio = ref('')
const editCategoria = ref<Plato['categoria'] | ''>('')

const editErrores = ref<{ nombre?: string; precio?: string; categoria?: string }>({})

function abrirModal(plato: Plato) {
  platoEnEdicion.value = plato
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
  if (!platoEnEdicion.value || !platoEnEdicion.value.id) return
  if (!validarEdicion()) return

  try {
    await actualizarPlato(platoEnEdicion.value.id, {
      nombre: editNombre.value.trim(),
      precio: Number(editPrecio.value),
      categoria: editCategoria.value as Plato['categoria']
    })

    cerrarModal()
  } catch (err) {
    console.error(err)
  }
}

// --- Eliminar plato ---

async function handleEliminarPlato(plato: Plato) {
  const confirmado = window.confirm(
    `Vas a eliminar el plato "${plato.nombre}". Esta acción no se puede deshacer. ¿Quieres continuar?`
  )

  if (!confirmado || !plato.id) return

  try {
    await eliminarPlato(plato.id)
  } catch (err) {
    console.error(err)
  }
}

// --- Contador de pedidos (versión final atómica) ---

async function handlePedido(plato: Plato) {
  if (!plato.id || !plato.disponible) return

  try {
    await incrementarPedidoAtomico(plato.id)
  } catch (err) {
    console.error(err)
  }
}
</script>

<template>
  <section class="platos-view">
    <h1>Panel de carta del Food Truck</h1>

    <p v-if="cargando">Cargando carta...</p>

    <p v-else-if="error" class="error">
      {{ error }}
    </p>

    <div v-else>
      <div class="resumen">
        <p>Total de platos: {{ totalPlatos }}</p>
        <p>Disponibles: {{ totalDisponibles }}</p>
      </div>

      <div class="buscador">
        <label>
          Buscar por nombre:
          <input
            v-model="terminoBusqueda"
            type="text"
            placeholder="Ej: Barros luco"
          />
        </label>
      </div>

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

      <p v-if="platosFiltrados.length === 0">
        No hay platos para mostrar con el filtro actual.
      </p>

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

          <p class="estado">
            Pedidos: <strong>{{ plato.vecesPedido }}</strong>
          </p>

          <button class="btn" @click="abrirModal(plato)">
            Editar
          </button>

          <button class="btn btn-secundario" @click="handleEliminarPlato(plato)">
            Eliminar
          </button>

          <button
            class="btn btn-pedido"
            :disabled="!plato.disponible"
            @click="handlePedido(plato)"
          >
            1 pedido
          </button>
        </article>
      </div>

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
:root {
  --color-bg: #fff7ec;
  --color-card: #ffffff;
  --color-border: #f2c291;
  --color-primary: #ff7f23;
  --color-primary-dark: #d95b10;
  --color-secondary: #ffb347;
  --color-text: #3b2f2f;
  --color-error: #c0392b;
}

.platos-view {
  max-width: 960px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
  background: radial-gradient(circle at top left, #ffe0b3, #fff7ec);
  min-height: 100vh;
  color: var(--color-text);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

h1 {
  font-size: 2rem;
  margin-bottom: 1rem;
  color: var(--color-primary-dark);
  text-align: center;
}

.resumen {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-bottom: 1rem;
  padding: 0.5rem 1rem;
  background: rgba(255, 127, 35, 0.08);
  border-radius: 999px;
  border: 1px solid rgba(255, 127, 35, 0.25);
}

.resumen p {
  margin: 0;
  font-weight: 600;
}

.buscador {
  display: flex;
  justify-content: center;
  margin-bottom: 0.8rem;
}

.buscador input {
  margin-left: 0.4rem;
  padding: 0.35rem 0.6rem;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: #fff;
}

.filtro {
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  justify-content: center;
}

select {
  padding: 0.35rem 0.6rem;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: #fff;
}

.platos-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
  margin-top: 1rem;
}

.plato-card {
  border: 1px solid var(--color-border);
  border-radius: 16px;
  padding: 1rem 1.1rem;
  background: #fffaf0;
  box-shadow: 0 4px 10px rgba(217, 91, 16, 0.12);
  position: relative;
  overflow: hidden;
}

.plato-card::before {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255, 127, 35, 0.08), transparent);
  pointer-events: none;
}

.plato-card header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.5rem;
}

.plato-card--no-disponible {
  opacity: 0.6;
  border-style: dashed;
  background: #fff4e6;
}

.plato-card--no-disponible .estado strong {
  color: var(--color-error);
}

.precio {
  font-weight: 700;
  color: var(--color-primary-dark);
}

.categoria,
.estado {
  margin: 0.2rem 0;
}

/* Botones */

.btn {
  margin-top: 0.5rem;
  padding: 0.45rem 0.9rem;
  border-radius: 999px;
  border: none;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 600;
  color: #fff;
  background: var(--color-primary-dark);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  transition: background 0.15s ease, transform 0.1s ease;
}

.btn:hover {
  background: #b54308;
  transform: translateY(-1px);
}

.btn:disabled {
  opacity: 0.5;
  cursor: default;
  box-shadow: none;
  transform: none;
}

.btn-secundario {
  background: #ffffff;
  color: var(--color-primary-dark);
  border: 1px solid var(--color-primary-dark);
}

.btn-pedido {
  background: var(--color-secondary);
  color: var(--color-text);
}

.formulario {
  margin-top: 2rem;
  border-top: 1px dashed var(--color-border);
  padding-top: 1.2rem;
}

.formulario h2 {
  color: var(--color-primary-dark);
}

.formulario form {
  display: grid;
  gap: 0.8rem;
  max-width: 420px;
  margin-top: 0.5rem;
}

.formulario label {
  display: block;
  font-size: 0.9rem;
  margin-bottom: 0.2rem;
}

.formulario input,
.formulario select {
  width: 100%;
  padding: 0.4rem 0.6rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: #fff;
}

.error {
  color: var(--color-error);
  font-size: 0.85rem;
  margin-top: 0.15rem;
}

/* Modal */

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}

.modal {
  background: #fffdf5;
  padding: 1.5rem 1.7rem;
  border-radius: 18px;
  max-width: 440px;
  width: 100%;
  border: 1px solid var(--color-border);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25);
}

.modal h2 {
  margin-top: 0;
  margin-bottom: 0.9rem;
  color: var(--color-primary-dark);
}

.modal form {
  display: grid;
  gap: 0.9rem;
}

.modal label {
  font-size: 0.9rem;
  margin-bottom: 0.15rem;
}

.modal input,
.modal select {
  width: 100%;
  padding: 0.4rem 0.6rem;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: #ffffff;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 0.6rem;
}
</style>