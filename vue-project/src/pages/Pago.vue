<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ArrowLeft, BusFront, Check, CheckCircle2, CreditCard, LockKeyhole, ShieldCheck, Smartphone } from "lucide-vue-next";

type MetodoPago="tarjeta"|"yape"|"plin";
type Confirmacion={codigo:string;metodo:string;total:number;fecha:string;asientos:number[]};

const router=useRouter();
const borrador=ref<any>(null),error=ref(""),procesando=ref(false),confirmacion=ref<Confirmacion|null>(null);
const metodo=ref<MetodoPago>("tarjeta"),acepta=ref(false);
const tarjeta=ref({numero:"",titular:"",vencimiento:"",cvv:""});
const operacion=ref("");

const asientos=computed<number[]>(()=>Array.isArray(borrador.value?.asientos)?borrador.value.asientos.map((id:unknown)=>Number(id)):[]);
const asientoDetalle=(id:number)=>borrador.value?.viaje?.asientos?.find((asiento:any)=>Number(asiento.id)===id);
const fechaLarga=(value:string)=>value?new Intl.DateTimeFormat("es-PE",{day:"2-digit",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(`${value.slice(0,10)}T00:00:00Z`)):"";
const etiquetaMetodo=computed(()=>metodo.value==="tarjeta"?"Tarjeta":metodo.value==="yape"?"Yape":"Plin");

onMounted(()=>{try{const data=JSON.parse(sessionStorage.getItem("reserva_borrador")||"null");if(!data?.viaje||!data?.asientos?.length||data?.pasajeros?.length!==data?.asientos?.length||!data?.contacto){error.value="Primero completa los datos de todos los pasajeros.";return}borrador.value=data}catch{error.value="No pudimos recuperar los datos de la reserva."}});

const formatearTarjeta=()=>{const digitos=tarjeta.value.numero.replace(/\D/g,"").slice(0,16);tarjeta.value.numero=digitos.replace(/(.{4})/g,"$1 ").trim()};
const formatearVencimiento=()=>{const digitos=tarjeta.value.vencimiento.replace(/\D/g,"").slice(0,4);tarjeta.value.vencimiento=digitos.length>2?`${digitos.slice(0,2)}/${digitos.slice(2)}`:digitos};
const limitarCvv=()=>{tarjeta.value.cvv=tarjeta.value.cvv.replace(/\D/g,"").slice(0,4)};
const limitarOperacion=()=>{operacion.value=operacion.value.replace(/\D/g,"").slice(0,12)};
const referenciaPago=()=>metodo.value==="tarjeta"?tarjeta.value.numero.replace(/\D/g,"").slice(-4):operacion.value;

const validar=()=>{
  if(!acepta.value)return "Acepta los términos de la compra para continuar.";
  if(metodo.value==="tarjeta"){
    if(tarjeta.value.numero.replace(/\D/g,"").length!==16)return "Ingresa los 16 dígitos de la tarjeta.";
    if(tarjeta.value.titular.trim().length<5)return "Ingresa el nombre del titular de la tarjeta.";
    if(!/^(0[1-9]|1[0-2])\/\d{2}$/.test(tarjeta.value.vencimiento))return "Ingresa una fecha de vencimiento válida en formato MM/AA.";
    if(!/^\d{3,4}$/.test(tarjeta.value.cvv))return "Ingresa un código de seguridad válido.";
  }else if(!/^\d{6,12}$/.test(operacion.value))return "Ingresa el código de operación de 6 a 12 dígitos.";
  return "";
};

const pagar=async()=>{
  error.value=validar();
  if(error.value||!borrador.value)return;
  procesando.value=true;
  try{
    const respuesta=await fetch(`${import.meta.env.VITE_API_URL||"http://localhost:3001/api"}/reservas/confirmar`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({salida_id:borrador.value.viaje.id,destino:borrador.value.viaje.destino,asiento_ids:asientos.value,pasajeros:borrador.value.pasajeros,contacto:borrador.value.contacto,metodo_pago:metodo.value,referencia:referenciaPago()})});
    const data=await respuesta.json().catch(()=>({}));
    if(!respuesta.ok)throw new Error(data.error||"No se pudo confirmar el pago.");
    confirmacion.value=data.reserva;
    sessionStorage.removeItem("reserva_borrador");
    window.scrollTo({top:0,behavior:"smooth"});
  }catch(e){error.value=e instanceof Error?e.message:"No se pudo conectar con el servidor."}finally{procesando.value=false}
};
</script>

<template>
<div class="min-h-screen bg-slate-100 text-slate-700">
  <header class="border-b border-slate-200 bg-white"><div class="mx-auto max-w-7xl px-4 py-5 sm:px-6"><button v-if="!confirmacion" @click="router.back()" class="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-orange-600"><ArrowLeft :size="17"/>Volver a los pasajeros</button><div class="grid grid-cols-4 gap-2 sm:gap-6"><div v-for="(paso,index) in ['Destino y fecha','Selecciona asientos','Registra tus datos','Realiza el pago']" :key="paso" class="min-w-0 text-center"><div class="mx-auto grid h-9 w-9 place-items-center rounded-full border text-sm font-bold sm:h-10 sm:w-10" :class="index<3||confirmacion?'border-emerald-500 bg-emerald-500 text-white':'border-orange-500 bg-orange-500 text-white'"><Check v-if="index<3||confirmacion" :size="17"/><span v-else>4</span></div><p class="mt-1 text-[10px] leading-tight sm:text-sm" :class="index===3&&!confirmacion?'font-bold text-orange-600':'text-slate-500'">{{ paso }}</p></div></div></div></header>

  <main class="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
    <section v-if="confirmacion" class="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-10"><span class="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-600"><CheckCircle2 :size="42"/></span><p class="mt-6 text-sm font-bold uppercase tracking-wider text-emerald-600">Reserva confirmada</p><h1 class="mt-2 text-3xl font-bold text-slate-900">¡Tu viaje está listo!</h1><p class="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">Registramos tu reserva correctamente. Conserva el código para cualquier consulta.</p><div class="mx-auto mt-7 max-w-md rounded-2xl bg-slate-50 p-5 text-left"><div class="flex items-center justify-between gap-4"><span class="text-sm text-slate-500">Código de reserva</span><strong class="text-lg text-slate-900">{{ confirmacion.codigo }}</strong></div><div class="my-4 border-t border-slate-200"></div><div class="grid grid-cols-2 gap-4 text-sm"><div><span class="text-slate-400">Asientos</span><p class="mt-1 font-bold text-slate-700">{{ confirmacion.asientos.join(', ') }}</p></div><div><span class="text-slate-400">Total pagado</span><p class="mt-1 font-bold text-slate-900">S/ {{ Number(confirmacion.total).toFixed(2) }}</p></div></div></div><button @click="router.push('/')" class="mt-7 w-full rounded-xl bg-orange-500 px-6 py-3.5 font-bold text-white transition hover:bg-orange-600 sm:w-auto">Volver a buscar viajes</button></section>

    <div v-else-if="!borrador" class="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700"><p class="font-bold">No podemos continuar</p><p class="mt-2 text-sm">{{ error }}</p><button @click="router.push('/')" class="mt-5 rounded-xl bg-slate-800 px-5 py-3 text-sm font-bold text-white">Buscar otro viaje</button></div>

    <div v-else class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
      <form @submit.prevent="pagar" class="space-y-5">
        <div><h1 class="text-2xl font-bold text-slate-800">Realiza el pago</h1><p class="mt-1 text-sm text-slate-500">Selecciona cómo deseas pagar tu reserva.</p></div>
        <div class="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-5 text-blue-700"><ShieldCheck :size="20" class="mt-0.5 shrink-0"/><p><strong>Entorno de demostración.</strong> El pago se registra en el sistema, pero aún no realiza un cobro bancario real.</p></div>
        <div v-if="error" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{{ error }}</div>

        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 class="font-bold text-slate-800">Medio de pago</h2><div class="mt-5 grid gap-3 sm:grid-cols-3"><button v-for="opcion in [{id:'tarjeta',nombre:'Tarjeta',detalle:'Visa o Mastercard'},{id:'yape',nombre:'Yape',detalle:'Código de operación'},{id:'plin',nombre:'Plin',detalle:'Código de operación'}]" :key="opcion.id" type="button" @click="metodo=opcion.id as MetodoPago;error=''" class="flex items-center gap-3 rounded-xl border p-4 text-left transition" :class="metodo===opcion.id?'border-orange-400 bg-orange-50 ring-2 ring-orange-100':'border-slate-200 hover:border-slate-300'"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-lg" :class="metodo===opcion.id?'bg-orange-500 text-white':'bg-slate-100 text-slate-500'"><CreditCard v-if="opcion.id==='tarjeta'" :size="20"/><Smartphone v-else :size="20"/></span><span><strong class="block text-sm text-slate-800">{{ opcion.nombre }}</strong><small class="text-slate-400">{{ opcion.detalle }}</small></span></button></div>

          <div v-if="metodo==='tarjeta'" class="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2"><label class="field sm:col-span-2">Número de tarjeta<div class="relative"><CreditCard :size="18" class="pointer-events-none absolute left-4 top-1/2 mt-1 -translate-y-1/2 text-slate-400"/><input v-model="tarjeta.numero" @input="formatearTarjeta" required inputmode="numeric" autocomplete="cc-number" class="input card-number-input" placeholder="0000 0000 0000 0000"/></div></label><label class="field sm:col-span-2">Nombre del titular<input v-model="tarjeta.titular" required autocomplete="cc-name" class="input uppercase" placeholder="COMO APARECE EN LA TARJETA"/></label><label class="field">Vencimiento<input v-model="tarjeta.vencimiento" @input="formatearVencimiento" required inputmode="numeric" maxlength="5" autocomplete="cc-exp" class="input" placeholder="MM/AA"/></label><label class="field">Código de seguridad<input v-model="tarjeta.cvv" @input="limitarCvv" required inputmode="numeric" maxlength="4" autocomplete="cc-csc" type="password" class="input" placeholder="CVV"/></label></div>

          <div v-else class="mt-6 border-t border-slate-100 pt-6"><div class="rounded-xl p-5" :class="metodo==='yape'?'bg-purple-50':'bg-teal-50'"><div class="flex items-center gap-3"><span class="grid h-11 w-11 place-items-center rounded-xl text-white" :class="metodo==='yape'?'bg-purple-600':'bg-teal-500'"><Smartphone :size="22"/></span><div><h3 class="font-bold text-slate-800">Paga con {{ etiquetaMetodo }}</h3><p class="text-sm text-slate-500">Realiza el pago desde tu aplicación e ingresa el código.</p></div></div><label class="field mt-5">Código de operación<input v-model="operacion" @input="limitarOperacion" required inputmode="numeric" minlength="6" maxlength="12" class="input bg-white" placeholder="6 a 12 dígitos"/></label></div></div>
        </section>

        <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm leading-5 shadow-sm"><input v-model="acepta" type="checkbox" class="mt-1 h-4 w-4 accent-orange-500"/><span>Acepto los términos de la compra y confirmo que los datos de los pasajeros son correctos.</span></label>
      </form>

      <aside class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-5"><div class="flex items-center gap-3 border-b border-slate-100 pb-4"><span class="grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600"><BusFront :size="20"/></span><div><p class="text-xs text-slate-400">Empresa</p><h2 class="font-bold text-slate-800">{{ borrador.viaje.empresa }}</h2></div></div><div class="mt-5"><p class="text-xs font-bold uppercase tracking-wide text-slate-400">Viaje</p><p class="mt-2 font-bold text-slate-800">{{ borrador.viaje.origen }} → {{ borrador.viaje.destino }}</p><p class="mt-1 text-sm capitalize text-slate-500">{{ fechaLarga(borrador.viaje.fecha) }} · {{ String(borrador.viaje.hora).slice(0,5) }}</p></div><div class="my-5 border-t border-slate-100"></div><div class="space-y-2"><div v-for="(id,index) in asientos" :key="id" class="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"><span>{{ borrador.pasajeros[index]?.nombre }} · Asiento {{ asientoDetalle(id)?.numero }}</span></div></div><div class="mt-5 flex items-end justify-between border-t border-slate-200 pt-4"><span class="text-sm font-semibold text-slate-500">Total a pagar</span><strong class="text-2xl font-bold text-slate-900">S/ {{ Number(borrador.total).toFixed(2) }}</strong></div><button @click="pagar" :disabled="procesando" class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3.5 font-bold text-white transition hover:bg-orange-600 disabled:cursor-wait disabled:bg-orange-300"><LockKeyhole :size="17"/>{{ procesando?'Procesando...':`Pagar S/ ${Number(borrador.total).toFixed(2)}` }}</button><p class="mt-3 text-center text-xs text-slate-400">Tus datos de tarjeta no se almacenan.</p></aside>
    </div>
  </main>
</div>
</template>

<style scoped>
@reference "../style.css";
.field{@apply block text-xs font-semibold text-slate-600}.input{@apply mt-2 block w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-3 font-normal text-slate-700 outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100}
.card-number-input{@apply pl-12}
</style>
