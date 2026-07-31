<script setup lang="ts">
// Esta vista se encarga de:
// - Suscribirse a la colección "platos" en tiempo real.
// - Mostrar estados de carga, error, vacío y con datos.
// - Renderizar las tarjetas de platos.
// - Integrar un formulario sencillo para crear platos (bloque 2 inicial).

import { ref, onMounted, onUnmounted, computed } from 'vue'
import {
  suscribirPlatos,
  crearPlato,
  type Plato
} from '../services/platosService'

// Estado reactivo para la lista de platos.
const platos = ref<Plato[]>([])

// Estado de UI: cargando, error, etc.
const cargando = ref(true)
const error = ref<string | null>(null)

// Filtro por categoría (opcional, base para más adelante).
const categoriaFiltro = ref<'todos' | Plato['categoria']>('todos')

// Referencia a la función de limpieza de la suscripción.
let unsubscribe: (() => void) | null = null

onMounted(() => {
  // Se abre la suscripción a Firestore cuando el componente se monta.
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
  // Se cierra la suscripción cuando el componente se destruye.
  // Esto evita fugas de memoria y consumo innecesario de lecturas.
  if (unsubscribe) {
    unsubscribe()
  }
})

// Lista filtrada según la categoría seleccionada.
const platosFiltrados = computed(() => {
  if (categoriaFiltro.value === 'todos') {
    return platos.value
  }
  return platos.value.filter(
    plato => plato.categoria === categoriaFiltro.value
  )
})

// Contadores de platos totales y disponibles.
const totalPlatos = computed(() => platos.value.length)

const totalDisponibles = computed(
  () => platos.value.filter(p => p.disponible).length
)

// --- Formulario simple para crear platos (bloque 2 base) ---

const formNombre = ref('')
const formPrecio = ref('')
const formCategoria = ref<Plato['categoria'] | ''>('')

const creando = ref(false)
const formErrores = ref<{ nombre?: string; precio?: string; categoria?: string }>({})

// Validación básica antes de enviar al servicio.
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
  // Se evita enviar si la validación falla.
  if (!validarFormulario()) return

  try {
    creando.value = true

    await crearPlato({
      nombre: formNombre.value.trim(),
      precio: Number(formPrecio.value),
      categoria: formCategoria.value as Plato['categoria']
    })

    // Si sale bien, se limpia el formulario.
    formNombre.value = ''
    formPrecio.value = ''
    formCategoria.value = ''

    // Los nuevos datos aparecen automáticamente gracias a la suscripción.
  } catch (err) {
    console.error(err)
    // Aquí podrías agregar un mensaje de error específico para el usuario.
  } finally {
    // Se libera el botón aunque la petición falle.
    creando.value = false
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
      <label>
        Filtrar por categoría:
        <select v-model="categoriaFiltro">
          <option value="todos">Todas</option>
          <option value="sandwich">Sandwich</option>
          <option value="acompanamiento">Acompañamiento</option>
          <option value="bebida">Bebida</option>
          <option value="postre">Postre</option>
        </select>
      </label>

      <!-- Estado: vacío (colección sin documentos o filtro sin resultados) -->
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
              {{ plato.precio.toLocaleString('es-CL', { style: 'currency', currency: 'CLP' }) }}
            </p>
          </header>

          <p class="categoria">Categoría: {{ plato.categoria }}</p>

          <p class="estado">
            Estado:
            <strong>
              {{ plato.disponible ? 'Disponible' : 'Agotado' }}
            </strong>
          </p>

          <!-- Aquí después se agregarán botones de editar, eliminar y contador de pedidos -->
        </article>
      </div>

      <!-- Formulario para agregar plato -->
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
            <p v-if="formErrores.nombre" class="error">{{ formErrores.nombre }}</p>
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
            <p v-if="formErrores.precio" class="error">{{ formErrores.precio }}</p>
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
            <p v-if="formErrores.categoria" class="error">{{ formErrores.categoria }}</p>
          </div>

          <button type="submit" :disabled="creando">
            {{ creando ? 'Guardando...' : 'Agregar plato' }}
          </button>
        </form>
      </section>
    </div>
  </section>
</template>

<style scoped>
.platos-view {
  max-width: 960px;
  margin: 0 auto;
  padding: 1.5rem;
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
</style>