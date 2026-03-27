

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";

import seatSvg from "../assets/seat.svg?raw";
const route = useRoute();
const router = useRouter();

const viajes = ref([]);
const pasoActual = 1;

// ✅ PASAJEROS COMO NUMERO
const pasajeros = parseInt(route.query.pasajeros);

const seatUrl1 = "https://cdn-icons-png.flaticon.com/512/12016/12016699.png";
const seatUrl2 = "https://cdn-icons-png.flaticon.com/512/5385/5385912.png";



const formatearFecha = (f) => {

  const partes = f.split('-');

  const anio = partes[0];
  const mes = partes[1];
  const dia = partes[2];

  return `${dia}/${mes}/${anio}`;

}



// ✅ FETCH BACKEND
onMounted(async()=>{
const res = await fetch(
`http://localhost:3000/api/buscarViajes?origen=${route.query.origen}&destino=${route.query.destino}&fecha=${route.query.fecha}&pasajeros=${route.query.pasajeros}`
);

let data = await res.json();

viajes.value = data.map(v => ({
  ...v,
  disponibles: Number(v.disponibles),
  delanteros: Number(v.delanteros),
  traseros: Number(v.traseros)
}));

});

// ✅ NAVEGACION
const seleccionarViajeFlexible = (v) => {
  router.push({
    path: "/asientos",
    query: {
      viajeId: v.id,
      origen: route.query.origen,
      destino: route.query.destino,
      fecha: route.query.fecha,
      hora: v.hora
    }
  });
};
</script>

<template>
<div class="min-h-screen bg-gray-100 p-6">

<!-- STEPPER -->
<div class="flex justify-center gap-10 mb-6">
<div class="text-center cursor-pointer" @click="router.push('/')">
<div class="w-10 h-10 rounded-full flex items-center justify-center mx-auto"
:class="pasoActual === 1 ? 'bg-orange-500 text-white' : 'border'">
1
</div>
<p class="text-sm mt-1">Destino y fecha</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">2</div>
<p class="text-sm mt-1">Selecciona asientos</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">3</div>
<p class="text-sm mt-1">Registra tus datos</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">4</div>
<p class="text-sm mt-1">Realiza el pago</p>
</div>
</div>


<!-- INFO -->
<div class="bg-white p-4 rounded mb-4 text-center">
Salida: {{ route.query.origen }} → 
Destino: {{ route.query.destino }} | 
Pasajeros: {{ pasajeros }} | 
Fecha: {{ formatearFecha(route.query.fecha) }}
</div>


<h1 class="text-2xl font-bold mb-6 text-center">
Camionetas disponibles
</h1>


<div class="grid md:grid-cols-2 gap-6">

<!-- TARJETA -->
<div v-for="v in viajes" :key="v.id"
class="bg-white rounded-xl shadow p-6">

<div class="flex justify-between">

<div>
<p class="text-lg font-bold">{{ route.query.origen }}</p>
<p class="text-xl font-bold">{{ v.hora }} hr</p>
</div>

<div class="text-orange-500 text-2xl">→ </div>

<div>
<p class="text-lg font-bold">{{ route.query.destino }}</p>
<p class="text-xl font-bold">{{ v.hora }} hr</p>
</div>

<div>
<p class="text-sm">Fecha</p>
<p class="text-xl font-bold">{{ formatearFecha(route.query.fecha) }}
</p>
</div>

</div>


<!-- DISPONIBLES -->
<p
class="mt-4 font-bold"
:class="v.disponibles < pasajeros
? 'text-yellow-500'
: v.disponibles == 0
? 'text-red-500'
: 'text-green-500'"
>
{{ v.disponibles }} asientos disponibles
</p>



<div class="flex items-center gap-4 mt-1 text-sm">
  <!-- ASIENTO DELANTERO NEGRO -->


<div class="flex items-center gap-1 text-black">

<div class="flex items-center gap-1">
    <img
      :src="seatUrl1"
      class="w-6 h-6 brightness">
      <span>
      Delantero: {{ v.delanteros }}
    </span>
  </div>

</div>



  
  <!-- ASIENTO TRASEROS GRIS -->
<div class="flex items-center gap-1 ">
<img
      :src="seatUrl2"
      class="w-6 h-6 brightness">
      <span>
Traseros: {{ v.traseros }}
</span>
</div>
</div>

<!-- MENSAJE -->
<p v-if="v.disponibles < pasajeros"
class="text-blue-500 text-sm">
⚠️ Esta camioneta no tiene suficientes asientos
para los {{ pasajeros }} pasajeros solicitados⚠️ 
</p>


<!-- BOTON -->
<button
@click="seleccionarViajeFlexible(v)"
class="mt-4 w-full py-2 rounded text-white"
:class="v.disponibles < pasajeros
? 'bg-yellow-500 hover:bg-yellow-600'
: 'bg-orange-500 hover:bg-orange-600'"
>
Seleccionar asiento
</button>

</div>

</div>

</div>
</template>
