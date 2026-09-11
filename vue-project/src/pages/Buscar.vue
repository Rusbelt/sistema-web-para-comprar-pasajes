<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import fondo from "../assets/camioneta-img1.jpg";

const router = useRouter();

const ciudades = ["Trujillo", "Llacuabamba", "Retamas", "Parcoy", "Buldibuyo"];

const origen = ref("");
const destino = ref("");
const fecha = ref("");
const pasajeros = ref(1);
const error = ref("");
const mostrarError = ref(false);

const maxPasajeros = 4;

const destinosDisponibles = computed(() => {
  return ciudades.filter((ciudad) => ciudad !== origen.value);
});

const lanzarError = (mensaje) => {
  error.value = mensaje;
  mostrarError.value = true;

  setTimeout(() => {
    mostrarError.value = false;
  }, 3000);
};

const seleccionarOrigen = (ciudad) => {
  origen.value = ciudad;

  if (destino.value === ciudad) {
    destino.value = "";
  }
};

const seleccionarDestino = (ciudad) => {
  destino.value = ciudad;
};

const intercambiarRuta = () => {
  if (!origen.value || !destino.value) {
    lanzarError("Seleccione origen y destino para intercambiar");
    return;
  }

  const origenTemporal = origen.value;
  origen.value = destino.value;
  destino.value = origenTemporal;
};

const sumar = () => {
  if (pasajeros.value < maxPasajeros) {
    pasajeros.value++;
  }
};

const restar = () => {
  if (pasajeros.value > 1) {
    pasajeros.value--;
  }
};

const buscar = () => {
  error.value = "";

  if (!origen.value) {
    lanzarError("Seleccione un origen");
    return;
  }

  if (!destino.value) {
    lanzarError("Seleccione un destino");
    return;
  }

  if (!fecha.value) {
    lanzarError("Seleccione una fecha");
    return;
  }

  if (origen.value === destino.value) {
    lanzarError("Origen y destino no pueden ser iguales");
    return;
  }

  const hoy = new Date();
  const fechaHoy = new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    hoy.getDate()
  );

  const partes = fecha.value.split("-");
  const fechaSeleccionada = new Date(
    partes[0],
    partes[1] - 1,
    partes[2]
  );

  if (fechaSeleccionada < fechaHoy) {
    lanzarError("No puedes seleccionar una fecha pasada");
    return;
  }

  router.push({
    path: "/viajes",
    query: {
      origen: origen.value,
      destino: destino.value,
      fecha: fecha.value,
      pasajeros: pasajeros.value,
    },
  });
};
</script>

<template>
  <div
    class="relative flex min-h-screen items-start justify-center overflow-x-hidden px-3 pb-5 pt-20 sm:items-center sm:px-5 sm:py-8 lg:justify-start lg:pl-8"
  >
    <button
      @click="router.push('/admin')"
      class="absolute right-3 top-3 z-20 rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/50 sm:right-5 sm:top-5 sm:px-4 sm:text-sm"
    >Administración</button>
    <!-- Imagen de fondo con zoom -->
    <div
      class="absolute inset-0 bg-cover bg-center bg-zoom"
      :style="{ backgroundImage: `url(${fondo})` }"
    ></div>

    <!-- Overlay elegante -->
    <div
      class="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/25"
    ></div>

    <!-- Mensaje de error flotante -->
    <div
      v-if="mostrarError"
      class="fixed top-5 left-1/2 -translate-x-1/2 bg-red-500 text-white px-5 py-3 rounded-xl shadow-xl z-50 text-sm font-medium"
    >
      ⚠️ {{ error }}
    </div>

    <!-- Formulario -->
    <div
      class="relative z-10 w-full max-w-[410px] rounded-2xl border border-white/40 bg-white/90 p-5 shadow-2xl backdrop-blur-md sm:p-8"
    >
      <div class="mb-6 text-center">
        <h1 class="text-2xl sm:text-3xl font-bold text-gray-900">
          Buscar Viaje
        </h1>

      </div>

      <!-- ORIGEN -->
      <div class="mb-4">
        <p class="text-sm font-bold mb-2 text-gray-800 flex items-center gap-1">
          📍 Origen
        </p>

        <div class="flex flex-wrap gap-2">
          <button
            v-for="ciudad in ciudades"
            :key="'origen-' + ciudad"
            @click="seleccionarOrigen(ciudad)"
            class="px-3 py-1.5 rounded-full border text-sm font-medium transition-all duration-200 active:scale-95"
            :class="
              origen === ciudad
                ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/30'
                : 'bg-white text-gray-700 border-gray-300 hover:border-orange-400 hover:bg-orange-50'
            "
          >
            {{ ciudad }}
          </button>
        </div>
      </div>

      <!-- Botón intercambiar -->
      <div class="flex justify-center my-3">
        <button
          @click="intercambiarRuta"
          class="w-9 h-9 rounded-full bg-gray-100 hover:bg-orange-100 text-gray-700 hover:text-orange-600 border border-gray-200 flex items-center justify-center transition-all duration-200 active:scale-90"
          title="Intercambiar origen y destino"
        >
          ⇅
        </button>
      </div>

      <!-- DESTINO -->
      <div class="mb-4">
        <p class="text-sm font-bold mb-2 text-gray-800 flex items-center gap-1">
          🏁 Destino
        </p>

        <div class="flex flex-wrap gap-2">
          <button
            v-for="ciudad in destinosDisponibles"
            :key="'destino-' + ciudad"
            @click="seleccionarDestino(ciudad)"
            class="px-3 py-1.5 rounded-full border text-sm font-medium transition-all duration-200 active:scale-95"
            :class="
              destino === ciudad
                ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/30'
                : 'bg-white text-gray-700 border-gray-300 hover:border-orange-400 hover:bg-orange-50'
            "
          >
            {{ ciudad }}
          </button>
        </div>
      </div>

      <!-- FECHA -->
      <div class="mb-4">
        <p class="text-sm font-bold mb-2 text-gray-800 flex items-center gap-1">
          📅 Fecha
        </p>

        <input
          type="date"
          v-model="fecha"
          class="w-full border border-gray-300 p-3 rounded-xl text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition"
        />
      </div>

      <!-- PASAJEROS -->
      <div class="mb-6">
        <p class="text-sm font-bold mb-2 text-gray-800 flex items-center gap-1">
          👤 N° Pasajeros
        </p>

        <div
          class="flex items-center justify-between border border-gray-300 bg-white p-3 rounded-xl"
        >
          <button
            @click="restar"
            :disabled="pasajeros === 1"
            class="bg-orange-500 text-white w-9 h-9 rounded-full flex items-center justify-center font-bold transition-all duration-200 active:scale-90 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-70"
          >
            -
          </button>

          <div class="text-center">
            <span class="font-bold text-xl text-gray-900">
              {{ pasajeros }}
            </span>
            <p class="text-[11px] text-gray-400 leading-none">
              máx. {{ maxPasajeros }}
            </p>
          </div>

          <button
            @click="sumar"
            :disabled="pasajeros === maxPasajeros"
            class="bg-orange-500 text-white w-9 h-9 rounded-full flex items-center justify-center font-bold transition-all duration-200 active:scale-90 disabled:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-70"
          >
            +
          </button>
        </div>
      </div>

      <!-- BUSCAR -->
      <button
        @click="buscar"
        class="bg-orange-500 text-white w-full py-3 rounded-xl font-semibold hover:bg-orange-600 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-orange-500/30 active:scale-95 transition-all duration-200"
      >
        Buscar
      </button>

      <!-- Resumen -->
      <p
        v-if="origen && destino && fecha"
        class="text-sm text-gray-600 mt-4 text-center"
      >
        {{ origen }} → {{ destino }} • {{ fecha }} • {{ pasajeros }}
        {{ pasajeros === 1 ? "pasajero" : "pasajeros" }}
      </p>
    </div>

    <!-- Texto lateral para desktop -->
    <div class="hidden xl:block relative z-10 ml-16 max-w-xl text-white">
      <span
        class="inline-flex items-center bg-orange-500/90 text-white px-4 py-2 rounded-full text-sm font-semibold shadow-lg"
      >
        🚗 Viajes rápidos y seguros
      </span>

      <h2 class="text-5xl font-extrabold leading-tight mt-5 drop-shadow-lg">
        Reserva tu viaje en minutos
      </h2>

      <p class="mt-5 text-lg text-white/90 leading-relaxed drop-shadow max-w-lg">
        Elige origen, destino, fecha y número de pasajeros de manera rápida,
        cómoda y sencilla.
      </p>

      <div class="mt-7 flex flex-wrap gap-3">
        <span
          class="bg-white/15 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full text-sm"
        >
          📍 Rutas frecuentes
        </span>

        <span
          class="bg-white/15 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full text-sm"
        >
          🕒 Reserva fácil
        </span>

        <span
          class="bg-white/15 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full text-sm"
        >
          👥 Hasta {{ maxPasajeros }} pasajeros
        </span>
      </div>
    </div>

    <!-- Tarjetas de rutas populares -->
    <div class="hidden 2xl:flex absolute bottom-8 right-8 gap-4 z-10">
      <div
        class="bg-white/15 backdrop-blur-md border border-white/20 text-white rounded-2xl p-4 w-52 shadow-xl"
      >
        <p class="text-xs text-white/70">Ruta popular</p>
        <h3 class="font-bold mt-1">Trujillo → Retamas</h3>
        <p class="text-sm text-white/80 mt-2">Consulta disponibilidad</p>
      </div>

      <div
        class="bg-white/15 backdrop-blur-md border border-white/20 text-white rounded-2xl p-4 w-52 shadow-xl"
      >
        <p class="text-xs text-white/70">Ruta frecuente</p>
        <h3 class="font-bold mt-1">Trujillo → Parcoy</h3>
        <p class="text-sm text-white/80 mt-2">Reserva rápida</p>
      </div>
    </div>
  </div>
</template>
