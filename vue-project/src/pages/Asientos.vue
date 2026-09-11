<script setup>
import { ref } from "vue";
import { useRoute } from "vue-router";
import seat from "../assets/seat.svg";

const seleccionado = ref(null);
const route = useRoute();
const precioDelantero = Number(route.query.precioDelantero || 0);
const precioTrasero = Number(route.query.precioTrasero || 0);

const asientos = [
  { id: 1, precio: precioDelantero, ocupado: false },
  { id: 2, precio: precioTrasero, ocupado: false },
  { id: 3, precio: precioTrasero, ocupado: true },
  { id: 4, precio: precioTrasero, ocupado: false }
];

const seleccionar = (a) => {
  if (!a.ocupado) {
    seleccionado.value = a.id;
  }
};


const color = (a) => {
  if (a.ocupado) return "#9ca3af";
  if (seleccionado.value === a.id) return "#f97316";
  return "#374151";
};


const filtro = (a) => {
  if (a.ocupado) return "grayscale(100%) opacity(0.4)";
  if (seleccionado.value === a.id)
    return "invert(45%) sepia(97%) saturate(1000%) hue-rotate(-10deg)";
  return "none";
};
</script>

<template>
<!-- ✅ STEPPER -->
<div class="mx-auto mb-0 grid max-w-3xl grid-cols-4 gap-2 bg-gray-100 px-4 py-5 sm:gap-6">

<div class="text-center">
<div class="w-10 h-10 bg-orange-500 text-white rounded-full flex items-center justify-center mx-auto">
1
</div>
<p class="mt-1 text-[10px] leading-tight sm:text-sm">Destino y fecha</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">
2
</div>
<p class="mt-1 text-[10px] leading-tight sm:text-sm">Selecciona asientos</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">
3
</div>
<p class="mt-1 text-[10px] leading-tight sm:text-sm">Registra tus datos</p>
</div>

<div class="text-center">
<div class="w-10 h-10 border rounded-full flex items-center justify-center mx-auto">
4
</div>
<p class="mt-1 text-[10px] leading-tight sm:text-sm">Realiza el pago</p>
</div>

</div>


<div class="min-h-screen flex flex-col items-center justify-start gap-5 bg-gray-100 px-4 py-6 lg:flex-row lg:items-start lg:justify-center lg:gap-8">

  <!-- ✅ PANEL VIAJE (IZQUIERDA) -->
  <div class="w-full max-w-sm rounded-xl bg-white p-4 shadow sm:p-6 lg:w-[300px]">

    <h3 class="text-lg font-bold mb-4">
      Viaje de ida
    </h3>

    <div class="mb-4">
      <p class="text-sm text-gray-500">22:30</p>
      <p class="text-sm">Embarque:</p>
      <p class="font-bold text-lg">Trujillo</p>
      <p class="text-xs text-gray-500">
        Av Nicolás Arriola 740 - 780, La Victoria - Lima
      </p>
      <p class="text-xs text-gray-400">
        Miércoles, 25 marzo del 2026
      </p>
    </div>

    <hr class="my-3"/>

    <div>
      <p class="text-sm text-gray-500">09:00</p>
      <p class="text-sm">Destino:</p>
      <p class="font-bold text-lg">Retamas</p>
      <p class="text-xs text-gray-500">
        Panam.Norte Km 558 Moche
      </p>
      <p class="text-xs text-gray-400">
        Jueves, 26 marzo del 2026
      </p>
    </div>

  </div>

  <!-- ✅ MAPA DE ASIENTOS (DERECHA) -->
  <div class="w-full max-w-sm rounded-xl bg-white p-4 shadow sm:p-6">

    <h2 class="text-center text-xl font-bold mb-4">
      Seleccione su asiento
    </h2>

    <div class="relative mx-auto h-[400px] w-[300px] max-w-full rounded-3xl border bg-gray-200">

      <!-- ASIENTO 1 -->
      <div
@click="seleccionar(asientos[0])"
class="absolute top-[40px] right-[40px] flex flex-col items-center cursor-pointer"
>
<img
:src="seat"
class="w-16 h-16 transition hover:scale-110"
:style="{ filter: filtro(asientos[0]) }"
/>
<span
class="text-[11px] font-bold px-2 py-[2px] rounded-full shadow border mb-1"
:class="asientos[0].ocupado
? 'bg-red-500 text-white border-red-500'
: seleccionado === asientos[0].id
? 'bg-orange-500 text-white border-orange-500'
: 'bg-white text-gray-700 border-gray-300'"
>
Asiento {{ asientos[0].id }}
</span>
</div>

<!-- ASIENTO 2 -->
<div
@click="seleccionar(asientos[1])"
class="absolute bottom-[80px] left-[20px] flex flex-col items-center cursor-pointer"
>
<img
:src="seat"
class="w-16 h-16 transition hover:scale-110"
:style="{ filter: filtro(asientos[1]) }"
/>
<span
class="text-[11px] font-bold px-2 py-[2px] rounded-full shadow border mb-1"
:class="asientos[1].ocupado
? 'bg-red-500 text-white border-red-500'
: seleccionado === asientos[1].id
? 'bg-orange-500 text-white border-orange-500'
: 'bg-white text-gray-700 border-gray-300'"
>
Asiento {{ asientos[1].id }}
</span>

</div>

<!-- ASIENTO 3 -->
<div
@click="seleccionar(asientos[2])"
class="absolute bottom-[80px] left-[110px] flex flex-col items-center cursor-pointer"
>
<img
:src="seat"
class="w-16 h-16 transition hover:scale-110"
:style="{ filter: filtro(asientos[2]) }"
/>
<span
class="text-[11px] font-bold px-2 py-[2px] rounded-full shadow border mb-1"
:class="asientos[2].ocupado
? 'bg-red-500 text-white border-red-500'
: seleccionado === asientos[2].id
? 'bg-orange-500 text-white border-orange-500'
: 'bg-white text-gray-700 border-gray-300'"
>
Asiento {{ asientos[2].id }}
</span>

</div>

<!-- ASIENTO 4 -->
<div
@click="seleccionar(asientos[3])"
class="absolute bottom-[80px] right-[20px] flex flex-col items-center cursor-pointer"
>
<img
:src="seat"
class="w-16 h-16 transition hover:scale-110"
:style="{ filter: filtro(asientos[3]) }"
/>
<span
class="text-[11px] font-bold px-2 py-[2px] rounded-full shadow border mb-1"
:class="asientos[3].ocupado
? 'bg-red-500 text-white border-red-500'
: seleccionado === asientos[3].id
? 'bg-orange-500 text-white border-orange-500'
: 'bg-white text-gray-700 border-gray-300'"
>
Asiento {{ asientos[3].id }}
</span>

</div>

</div>

<div v-if="seleccionado" class="mt-6 text-center">
<h3 class="text-lg font-bold">
Precio:
S/
{{ asientos.find(a => a.id === seleccionado).precio }}
</h3>
</div>

</div>
<!-- ✅ PANEL PASAJEROS (DERECHA) -->
  <div class="w-full max-w-sm rounded-xl bg-white p-4 shadow sm:p-6 lg:w-[300px]">

    <h3 class="text-lg font-bold mb-4">
      Pasajeros
    </h3>

    <hr class="mb-4"/>

    <div class="flex justify-between items-center bg-gray-100 p-3 rounded mb-4">
      <p class="font-bold">Adulto 1</p>
      <p class="text-gray-500">Sin selección</p>
      <div class="w-5 h-5 border-2 border-orange-500 rounded-full"></div>
    </div>

    <hr class="mb-4"/>

    <p class="font-bold mb-4">
      Total 1 asientos:
      <span class="text-orange-500">
        S/0
      </span>
    </p>

    <button
    class="bg-orange-500 text-white w-full py-2 rounded hover:bg-orange-600">
      REGISTRAR PASAJEROS
    </button>

  </div>
</div>

</template>
