<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import fondo from "../assets/camioneta-img1.jpg";
const router = useRouter();

const origen = ref("");
const destino = ref("");
const fecha = ref("");
const pasajeros = ref(1);
const error = ref("");

const mostrarError = ref(false);

const lanzarError = (mensaje) => {
  error.value = mensaje;
  mostrarError.value = true;

  setTimeout(() => {
    mostrarError.value = false;
  }, 3000);
};


const sumar = () => {
  if (pasajeros.value < 4) pasajeros.value++;
};

const restar = () => {
  if (pasajeros.value > 1) pasajeros.value--;
};

const buscar = () => {

  error.value = "";

  // 🔴 ORIGEN
  if (!origen.value) {

    lanzarError( "Seleccione un origen");
    return;
  }

  // 🔴 DESTINO
  if (!destino.value) {
    lanzarError( "Seleccione un destino");
    return;
  }

  // 🔴 FECHA
  if (!fecha.value) {
    lanzarError("Seleccione una fecha");
    return;
  }

  // 🔴 MISMO ORIGEN Y DESTINO
  if (origen.value === destino.value) {
    lanzarError ("Origen y destino no pueden ser iguales");
    return;
  }

  // 🔴 FECHA PASADA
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
  lanzarError( "No puedes seleccionar una fecha pasada");
  return;
}

  // ✅ TODO OK
  router.push({
    path: "/viajes",
    query: {
      origen: origen.value,
      destino: destino.value,
      fecha: fecha.value,
      pasajeros: pasajeros.value
    }
  });

};

</script>

<template>


<div
 class="min-h-screen flex items-center justify-start pl-7 bg-cover bg-center relative"
:style="{ backgroundImage: `url(${fondo})` }"
>

<div class="absolute inset-0 bg-black opacity-40"></div>
<div
v-if="mostrarError"
class="absolute top-5 left-1/2 transform -translate-x-1/2 bg-red-500 text-white px-4 py-2 rounded shadow-lg animate-bounce z-20"
>
⚠️ {{ error }}
</div>

<div class="relative bg-white p-8 rounded-xl shadow-lg w-[400px] z-10">

<h1 class="text-2xl font-bold mb-6 text-center">
Buscar Viaje
</h1>

<!-- ORIGEN -->
<p class="text-sm font-bold mb-1">Origen</p>
<div class="flex flex-wrap gap-2 mb-4">

<button
@click="origen = 'Trujillo'"
class="px-3 py-1 rounded border text-sm"
:class="origen === 'Trujillo'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Trujillo
</button>

<button
@click="origen = 'Llacuabamba'"
class="px-3 py-1 rounded border text-sm"
:class="origen === 'Llacuabamba'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Llacuabamba
</button>

<button
@click="origen = 'Retamas'"
class="px-3 py-1 rounded border text-sm"
:class="origen === 'Retamas'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Retamas
</button>

<button
@click="origen = 'Parcoy'"
class="px-3 py-1 rounded border text-sm"
:class="origen === 'Parcoy'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Parcoy
</button>

<button
@click="origen = 'Buldibuyo'"
class="px-3 py-1 rounded border text-sm"
:class="origen === 'Buldibuyo'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Buldibuyo
</button>

</div>

<!-- DESTINO -->
<p class="text-sm font-bold mb-1">Destino</p>
<div class="flex flex-wrap gap-2 mb-4">

<button
@click="destino = 'Retamas'"
class="px-3 py-1 rounded border text-sm"
:class="destino === 'Retamas'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Retamas
</button>

<button
@click="destino = 'Llacuabamba'"
class="px-3 py-1 rounded border text-sm"
:class="destino === 'Llacuabamba'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Llacuabamba
</button>

<button
@click="destino = 'Parcoy'"
class="px-3 py-1 rounded border text-sm"
:class="destino === 'Parcoy'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Parcoy
</button>

<button
@click="destino = 'Buldibuyo'"
class="px-3 py-1 rounded border text-sm"
:class="destino === 'Buldibuyo'
? 'bg-orange-500 text-white'
: 'bg-white'"
>
Buldibuyo
</button>

</div>

<!-- FECHA -->
<input
type="date"
v-model="fecha"
class="w-full border p-2 mb-4 rounded focus:outline-none focus:ring-2 focus:ring-orange-400"
/>

<!-- PASAJEROS -->
<p class="text-sm font-bold mb-1">N° Pasajeros</p>
<div class="flex items-center justify-center gap-6 border p-2 mb-6 rounded">

<button
@click="restar"
:disabled="pasajeros === 1"
class="bg-orange-500 text-white w-8 h-8 rounded-full flex items-center justify-center disabled:bg-gray-300"
>
-
</button>

<span class="font-bold text-lg">
{{ pasajeros }}
</span>

<button
@click="sumar"
:disabled="pasajeros === 4"
class="bg-orange-500 text-white w-8 h-8 rounded-full flex items-center justify-center disabled:bg-gray-300"
>
+
</button>

</div>

<!-- BUSCAR -->
<button
@click="buscar"
class="bg-orange-500 text-white w-full py-2 rounded hover:bg-orange-600 transition"
>
Buscar
</button>

<p v-if="error" class="text-red-500 text-sm mt-2">
{{ error }}
</p>


</div>

</div>

</template>