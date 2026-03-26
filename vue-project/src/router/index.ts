import { createRouter, createWebHistory } from "vue-router";
import Buscar from "../pages/Buscar.vue";
import Viajes from "../pages/Viajes.vue";
import Asientos from "../pages/Asientos.vue";

const routes = [
  { path: "/", component: Buscar },
  { path: "/viajes", component: Viajes },
  { path: "/asientos", component: Asientos }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;