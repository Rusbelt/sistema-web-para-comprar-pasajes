import { createRouter, createWebHistory } from "vue-router";
import Buscar from "../pages/Buscar.vue";
import Viajes from "../pages/Viajes.vue";
import Asientos from "../pages/SeleccionAsientos.vue";
import Pasajeros from "../pages/Pasajeros.vue";
import Pago from "../pages/Pago.vue";
import Admin from "../pages/Admin.vue";

const routes = [
  { path: "/", component: Buscar },
  { path: "/viajes", component: Viajes },
  { path: "/asientos", component: Asientos },
  { path: "/pasajeros", component: Pasajeros },
  { path: "/pago", component: Pago },
  { path: "/admin", component: Admin }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;
