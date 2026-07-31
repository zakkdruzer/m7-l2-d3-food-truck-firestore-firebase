# Panel de carta del Food Truck (Vue 3 + Firestore)

Aplicación Vue 3 que administra la carta de un food truck usando Cloud Firestore como base de datos en la nube. Permite ver la carta en tiempo real, agregar platos, editarlos, marcarlos agotados, eliminarlos y registrar pedidos con un contador seguro.

## Tecnologías

- [Vue 3](https://vuejs.org/) (Composition API)
- [Vite](https://vitejs.dev/) como bundler
- [Vue Router](https://router.vuejs.org/) con `createWebHashHistory`
- [Firebase](https://firebase.google.com/) / Cloud Firestore
- TypeScript en servicios y vistas

## Funcionalidades

- **Lectura en tiempo real** de la colección `platos` usando `onSnapshot`.
- **Mostrar carta** ordenada por categoría y precio (índice compuesto en Firestore).
- Estados de **cargando**, **error**, **vacío** y **con datos**.
- **Agregar plato** con validación:
  - Nombre mínimo 3 caracteres.
  - Precio numérico mayor que 0.
  - Categoría dentro de `sandwich`, `acompanamiento`, `bebida`, `postre`.
- Campos extra al crear:
  - `disponible` (true).
  - `vecesPedido` (0).
  - `creadoEn` usando `serverTimestamp`.
- **Editar plato** en un modal:
  - Actualiza nombre, precio y categoría sin tocar `vecesPedido` ni `creadoEn`.
- **Eliminar plato** con confirmación explícita y sincronización en tiempo real.
- **Contador de pedidos**:
  - Botón `1 pedido` por plato.
  - Versión final usa operación atómica `increment(1)` en Firestore para evitar condiciones de carrera.
- **Buscador por nombre** y filtro por categoría en el cliente.

## Estructura principal

- `src/firebase.ts`: módulo de conexión a Firebase / Firestore. Inicializa una sola vez y exporta `db`.
- `src/services/platosService.ts`: capa de servicios para la colección `platos` (CRUD + contador).
- `src/views/PlatosView.vue`: vista principal del panel (estado, UI, modal, botones).
- `src/router/index.ts`: configuración de Vue Router con `createWebHashHistory`.

## Configuración de Firebase

1. Crear proyecto en Firebase y activar Cloud Firestore.
2. Registrar app Web y copiar el objeto `firebaseConfig`.
3. Crear archivo `.env.local` en la raíz del proyecto:

```bash
VITE_FIREBASE_API_KEY=TU_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=ID_MENSAJES
VITE_FIREBASE_APP_ID=ID_APP_WEB
```

4. Asegurarse de que `.env.local` esté en `.gitignore`.
5. `src/firebase.ts` lee estas variables con `import.meta.env.VITE_...`.

## Scripts

```bash
# instalar dependencias
npm install

# desarrollo
npm run dev

# build de producción
npm run build

# preview de producción
npm run preview

# deploy a GitHub Pages (usa gh-pages, carpeta dist)
npm run deploy
```

## Deploy en GitHub Pages

1. En `vite.config.js`:

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/NOMBRE_DEL_REPO/', // reemplazar por el nombre real del repo
})
```

2. Instalar `gh-pages`:

```bash
npm install gh-pages --save-dev
```

3. En `package.json` agregar:

```json
"scripts": {
  "build": "vite build",
  "deploy": "gh-pages -d dist"
}
```

4. Ejecutar:

```bash
npm run build
npm run deploy
```

5. Configurar GitHub Pages para usar la rama `gh-pages`.

## Puedes ver el resultado en

https://zakkdruzer.github.io/m7-l2-d3-food-truck-firestore-firebase
