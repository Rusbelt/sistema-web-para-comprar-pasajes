<script setup>
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

const viajes = ref([]);

onMounted(async () => {
  const res = await fetch(
    `http://localhost:3000/api/buscarViajes?origen=${route.query.origen}&destino=${route.query.destino}&fecha=${route.query.fecha}&pasajeros=${route.query.pasajeros}`
  );
  viajes.value = await res.json();
});

const seleccionarViaje = (v) => {
  router.push({
    path: "/asientos",
    query: {
      viajeId: v.id
    }
  });
};
</script>

<template>
<div class="min-h-screen bg-gray-100 p-6">

<!-- ✅ STEPPER -->
<div class="flex justify-center gap-10 mb-6">

<div class="text-center">
<div class="w-10 h-10 bg-orange-500 text-white rounded-full flex items-center justify-center mx-auto">
1
</div>
<p class="text-sm mt-1">Destino y fecha</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">
2
</div>
<p class="text-sm mt-1">Selecciona asientos</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">
3
</div>
<p class="text-sm mt-1">Registra tus datos</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">
4
</div>
<p class="text-sm mt-1">Realiza el pago</p>
</div>

</div>

<!-- ✅ ORIGEN DESTINO -->
<div class="bg-white p-4 rounded mb-4 text-center">
Salida: {{ route.query.origen }}
→
Destino: {{ route.query.destino }}
|
Pasajeros: {{ route.query.pasajeros }}
|
Fecha: {{ route.query.fecha }}
</div>

<h1 class="text-2xl font-bold mb-6 text-center">
Camionetas disponibles
</h1>

<div class="grid md:grid-cols-2 gap-6">

<div
v-for="v in viajes"
:key="v.id"
class="bg-white rounded-xl shadow p-6"
>

<div class="flex justify-between">

<div>
<p class="text-lg font-bold">
{{ route.query.origen }}
</p>

<p class="text-xl font-bold">
{{ v.hora }} hr
</p>
</div>

<div class="text-orange-500 text-2xl">
→
</div>

<div>
<p class="text-lg font-bold">
{{ route.query.destino }}
</p>

<p class="text-xl font-bold">
{{ v.hora }} hr
</p>
</div>

<div>
<p class="text-sm">Fecha</p>
<p class="text-xl font-bold">
{{ route.query.fecha }}
</p>
</div>

</div>

<p
class="mt-4 font-bold"
:class="v.disponibles == 0 ? 'text-red-500' : 'text-green-500'"
>
{{
v.disponibles == 0
? 'COMPLETO'
: v.disponibles + ' asientos disponibles'
}}
</p>

<button
:disabled="v.disponibles == 0"
@click="seleccionarViaje(v)"
class="mt-4 w-full py-2 rounded text-white"
:class="v.disponibles == 0
? 'bg-gray-400'
: 'bg-orange-500 hover:bg-orange-600'"
>
Seleccionar asiento
</button>

</div>

</div>

</div>
</template>
``