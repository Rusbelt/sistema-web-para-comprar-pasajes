<script setup lang="ts">
import { Plus, Trash2, X } from "lucide-vue-next";

type Destino = { destino:string; precio_trasero:number; precio_delantero:number };
type Salida = { camioneta_id:string; chofer_id:string; origen:string; fecha:string; hora:string; destinos:Destino[] };

const model=defineModel<Salida>({required:true});
const props=defineProps<{choferes:any[];camionetas:any[];ciudades:string[];guardando:boolean;editando:boolean}>();
const emit=defineEmits<{close:[];submit:[]}>();
const fechaMinima=new Date().toLocaleDateString("en-CA");

const agregarDestino=()=>{if(model.value.destinos.length<props.ciudades.length-1)model.value.destinos.push({destino:"",precio_trasero:200,precio_delantero:250})};
const quitarDestino=(index:number)=>{if(model.value.destinos.length>1)model.value.destinos.splice(index,1)};
const cambiarOrigen=()=>{model.value.destinos.forEach(destino=>{if(destino.destino===model.value.origen)destino.destino=""})};
const ciudadesDisponibles=(index:number)=>props.ciudades.filter(ciudad=>ciudad!==model.value.origen&&!model.value.destinos.some((item,i)=>i!==index&&item.destino===ciudad));
</script>

<template>
<Teleport to="body">
  <Transition name="salida-modal">
    <div class="fixed inset-0 z-[120] overflow-y-auto bg-slate-900/45 p-3 backdrop-blur-[2px] sm:p-6" @click.self="emit('close')">
      <form @submit.prevent="emit('submit')" class="mx-auto my-auto w-full max-w-6xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div><div class="flex items-center gap-2 text-xl font-bold text-slate-800"><Plus :size="21"/>{{ editando?'Editar salida':'Nueva salida' }}</div><p class="mt-1 text-sm text-slate-500">Selecciona el origen, las paradas y las tarifas del recorrido.</p></div>
          <button type="button" @click="emit('close')" class="inline-flex items-center gap-2 rounded-lg bg-slate-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"><X :size="16"/>Cerrar formulario</button>
        </div>

        <div class="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-6">
          <label class="field md:col-span-2">Chofer<select v-model="model.chofer_id" required class="input"><option value="">Selecciona un chofer</option><option v-for="chofer in choferes" :key="chofer.id" :value="String(chofer.id)">{{ chofer.nombre }} · {{ chofer.licencia }}</option></select></label>
          <label class="field md:col-span-2">Camioneta<select v-model="model.camioneta_id" required class="input"><option value="">Selecciona una camioneta</option><option v-for="camioneta in camionetas" :key="camioneta.id" :value="String(camioneta.id)">{{ camioneta.placa }} · {{ camioneta.total_asientos }} asientos</option></select></label>
          <label class="field md:col-span-2">Ciudad de origen<select v-model="model.origen" required class="input" @change="cambiarOrigen"><option v-for="ciudad in ciudades" :key="ciudad" :value="ciudad">{{ ciudad }}</option></select></label>
          <label class="field sm:col-span-1 md:col-span-2">Fecha<input v-model="model.fecha" required type="date" :min="fechaMinima" class="input"/></label>
          <label class="field sm:col-span-1 md:col-span-2">Hora<input v-model="model.hora" required type="time" class="input"/></label>
        </div>

        <div class="my-6 border-t border-slate-100"></div>
        <div class="flex flex-wrap items-center justify-between gap-3"><div><h3 class="font-bold text-slate-800">Paradas y precios</h3><p class="text-xs text-slate-500">Cada destino debe ser diferente al origen.</p></div><button type="button" @click="agregarDestino" :disabled="model.destinos.length>=ciudades.length-1" class="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:bg-slate-300"><Plus :size="16"/>Agregar parada</button></div>

        <div class="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div v-for="(parada,index) in model.destinos" :key="index" class="grid items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[28px_minmax(100px,1fr)_80px_80px_auto]">
            <span class="mb-2 grid h-8 w-8 place-items-center rounded-full bg-white text-xs font-bold text-slate-500 shadow-sm">{{ index+1 }}</span>
            <label class="field">Destino<select v-model="parada.destino" required class="input"><option value="">Selecciona</option><option v-for="ciudad in ciudadesDisponibles(index)" :key="ciudad" :value="ciudad">{{ ciudad }}</option></select></label>
            <label class="field">Trasero S/<input v-model.number="parada.precio_trasero" required type="number" min="1" step="0.01" class="input"/></label>
            <label class="field">Delantero S/<input v-model.number="parada.precio_delantero" required type="number" min="1" step="0.01" class="input"/></label>
            <button v-if="model.destinos.length>1" type="button" @click="quitarDestino(index)" class="mb-0.5 inline-flex h-11 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 text-xs font-bold text-red-600 transition hover:bg-red-100"><Trash2 :size="14"/>Eliminar</button>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5"><p v-if="!choferes.length||!camionetas.length" class="mr-auto text-xs text-amber-700">Primero registra un chofer y una camioneta.</p><button type="button" @click="emit('close')" class="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100">Cancelar</button><button :disabled="guardando||!choferes.length||!camionetas.length" class="rounded-lg bg-orange-500 px-7 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-600 disabled:bg-slate-300">{{ guardando?'Guardando…':editando?'Guardar cambios':'Programar salida' }}</button></div>
      </form>
    </div>
  </Transition>
</Teleport>
</template>

<style scoped>
@reference "../style.css";
.field{@apply block text-xs font-semibold text-slate-500}.input{@apply mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 font-normal text-slate-700 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100}
.salida-modal-enter-active,.salida-modal-leave-active{transition:opacity .2s ease}.salida-modal-enter-from,.salida-modal-leave-to{opacity:0}
@media(max-width:639px){form{margin-block:0}.field{min-width:0}}
</style>
