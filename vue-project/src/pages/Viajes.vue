<script setup>
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

const viajes = ref([]);
const pasoActual = 1;
const cargando = ref(false);
const error = ref("");

// PASAJEROS COMO NUMERO SEGURO
const pasajeros = parseInt(route.query.pasajeros || "1");

const seatUrl1 = "https://cdn-icons-png.flaticon.com/512/12016/12016699.png";
const seatUrl2 = "https://cdn-icons-png.flaticon.com/512/5385/5385912.png";

const formatearFecha = (f) => {
  if (!f) return "";

  const partes = String(f).split("-");

  if (partes.length !== 3) {
    return f;
  }

  const anio = partes[0];
  const mes = partes[1];
  const dia = partes[2];

  return `${dia}/${mes}/${anio}`;
};

// FETCH BACKEND
onMounted(async () => {
  try {
    cargando.value = true;
    error.value = "";

    const origen = route.query.origen || "";
    const destino = route.query.destino || "";
    const fecha = route.query.fecha || "";
    const pasajerosQuery = route.query.pasajeros || "1";

    const res = await fetch(
      `${import.meta.env.VITE_API_URL || "http://localhost:3001/api"}/buscarViajes?origen=${origen}&destino=${destino}&fecha=${fecha}&pasajeros=${pasajerosQuery}`
    );

    if (!res.ok) {
      throw new Error("Error al consultar el backend");
    }

    const data = await res.json();

    // Soporta si tu backend devuelve array directo
    // o si devuelve { viajes: [...] }
    const listaViajes = Array.isArray(data)
      ? data
      : Array.isArray(data.viajes)
      ? data.viajes
      : [];

    viajes.value = listaViajes.map((v) => ({
      ...v,
      disponibles: Number(v.disponibles || 0),
      delanteros: Number(v.delanteros || 0),
      traseros: Number(v.traseros || 0),
    }));
  } catch (e) {
    console.error("Error cargando viajes:", e);
    error.value = "No se pudieron cargar los viajes.";
  } finally {
    cargando.value = false;
  }
});

// NAVEGACION
const seleccionarViajeFlexible = (v) => {
  router.push({
    path: "/asientos",
    query: {
      viajeId: v.id,
      origen: route.query.origen,
      destino: route.query.destino,
      fecha: route.query.fecha,
      hora: v.hora,
      pasajeros: route.query.pasajeros || "1",
      empresa: v.empresa,
      camionetaId: v.camioneta_id,
      precioDelantero: v.precio_delantero,
      precioTrasero: v.precio_trasero,
    },
  });
};
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 p-4 sm:p-6">

    <!-- STEPPER -->
    <div class="mx-auto mb-7 grid max-w-3xl grid-cols-4 gap-2 sm:gap-6">
      <div class="min-w-0 cursor-pointer text-center" @click="router.push('/')">
        <div
          class="w-10 h-10 rounded-full flex items-center justify-center mx-auto shadow-md"
          :class="pasoActual === 1 ? 'bg-orange-500 text-white' : 'border border-gray-400'"
        >
          1
        </div>
        <p class="mt-1 text-[10px] leading-tight text-gray-700 sm:text-sm">Destino y fecha</p>
      </div>

      <div class="min-w-0 text-center">
        <div
          class="w-10 h-10 border border-gray-400 rounded-full flex items-center justify-center mx-auto text-gray-500 bg-white"
        >
          2
        </div>
        <p class="mt-1 text-[10px] leading-tight text-gray-500 sm:text-sm">Selecciona asientos</p>
      </div>

      <div class="min-w-0 text-center">
        <div
          class="w-10 h-10 border border-gray-400 rounded-full flex items-center justify-center mx-auto text-gray-500 bg-white"
        >
          3
        </div>
        <p class="mt-1 text-[10px] leading-tight text-gray-500 sm:text-sm">Registra tus datos</p>
      </div>

      <div class="min-w-0 text-center">
        <div
          class="w-10 h-10 border border-gray-400 rounded-full flex items-center justify-center mx-auto text-gray-500 bg-white"
        >
          4
        </div>
        <p class="mt-1 text-[10px] leading-tight text-gray-500 sm:text-sm">Realiza el pago</p>
      </div>
    </div>

    <!-- INFO -->
    <div class="mb-6 flex flex-wrap justify-center gap-x-2 gap-y-1 rounded-xl border border-gray-200 bg-white p-4 text-center text-sm shadow-sm sm:text-base">
      <span class="font-semibold text-gray-800">
        Salida: {{ route.query.origen }}
      </span>

      <span class="hidden text-gray-400 sm:inline">|</span>

      <span class="font-semibold text-gray-800">
        Destino: {{ route.query.destino }}
      </span>

      <span class="hidden text-gray-400 sm:inline">|</span>

      <span class="text-gray-700">
        Pasajeros: {{ pasajeros }}
      </span>

      <span class="hidden text-gray-400 sm:inline">|</span>

      <span class="text-gray-700">
        Fecha: {{ formatearFecha(route.query.fecha) }}
      </span>
    </div>

    <!-- TITULO -->
    <h1 class="mb-7 text-center text-2xl font-bold text-gray-800 sm:text-3xl">
      Camionetas disponibles
    </h1>

    <!-- CARGANDO -->
    <div
      v-if="cargando"
      class="bg-white p-6 rounded-xl text-center shadow text-gray-600 font-semibold"
    >
      Cargando viajes...
    </div>

    <!-- ERROR -->
    <div
      v-else-if="error"
      class="bg-red-100 text-red-600 p-4 rounded-xl text-center font-semibold"
    >
      {{ error }}
    </div>

    <!-- SIN VIAJES -->
    <div
      v-else-if="viajes.length === 0"
      class="bg-white p-6 rounded-xl text-center shadow text-gray-600"
    >
      No hay viajes disponibles para esta búsqueda.
    </div>

    <!-- GRID -->
    <div v-else class="grid gap-5 lg:grid-cols-2">

      <!-- TARJETA -->
      <div
        v-for="v in viajes"
        :key="v.id"
        class="rounded-2xl border border-gray-100 bg-white p-4 shadow-md transition duration-300 hover:shadow-xl sm:p-6"
      >

        <div class="grid grid-cols-2 items-start gap-4 sm:grid-cols-[1fr_auto_1fr_auto]">

          <div>
            <p class="text-sm text-gray-500">Salida</p>
            <p class="text-lg font-bold text-gray-800">
              {{ route.query.origen }}
            </p>
            <p class="text-xl font-bold text-orange-500">
              {{ v.hora }} hr
            </p>
          </div>

          <div class="hidden pt-6 text-2xl font-bold text-orange-500 sm:block">
            →
          </div>

          <div>
            <p class="text-sm text-gray-500">Destino</p>
            <p class="text-lg font-bold text-gray-800">
              {{ route.query.destino }}
            </p>
            <p class="text-xl font-bold text-orange-500">
              {{ v.hora }} hr
            </p>
          </div>

          <div class="col-span-2 rounded-lg bg-gray-50 p-3 text-left sm:col-span-1 sm:bg-transparent sm:p-0 sm:text-right">
            <p class="text-sm text-gray-500">Fecha</p>
            <p class="text-lg font-bold text-gray-800">
              {{ formatearFecha(route.query.fecha) }}
            </p>
          </div>

        </div>

        <!-- LINEA -->
        <div class="border-t border-gray-200 my-4"></div>

        <!-- DISPONIBLES -->
        <p
          class="font-bold"
          :class="v.disponibles < pasajeros
            ? 'text-yellow-500'
            : v.disponibles === 0
            ? 'text-red-500'
            : 'text-green-600'"
        >
          {{ v.disponibles }} asientos disponibles
        </p>

        <!-- ASIENTOS -->
        <!-- ASIENTOS -->
<div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-700">

  <div class="flex items-center gap-2">
    <img :src="seatUrl1" class="h-6 w-6 object-contain" alt="Asiento delantero" />
    <span>
      Delantero:
      <strong>{{ v.delanteros }}</strong> · S/{{ Number(v.precio_delantero).toFixed(0) }}
    </span>
  </div>

  <div class="flex items-center gap-2">
    <img :src="seatUrl2" class="h-6 w-6 object-contain" alt="Asiento trasero" />
    <span>
      Traseros:
      <strong>{{ v.traseros }}</strong> · S/{{ Number(v.precio_trasero).toFixed(0) }}
    </span>
  </div>

</div>

        <!-- MENSAJE -->
        <p
          v-if="v.disponibles < pasajeros"
          class="mt-4 bg-yellow-100 text-yellow-700 text-sm p-3 rounded-lg"
        >
          ⚠️ Esta camioneta no tiene suficientes asientos para los
          {{ pasajeros }} pasajeros solicitados.
        </p>

        <!-- BOTON -->
        <button
          @click="seleccionarViajeFlexible(v)"
          class="mt-5 w-full py-3 rounded-lg text-white font-semibold transition"
          :class="v.disponibles < pasajeros
            ? 'bg-yellow-500 hover:bg-yellow-600'
            : 'bg-orange-500 hover:bg-orange-600 hover:shadow-md'"
        >
          Seleccionar asiento
        </button>

      </div>

    </div>

  </div>
</template>
