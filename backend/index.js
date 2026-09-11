const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const pool = require("./db");

const app = express();
const PORT = Number(process.env.PORT || 3001);
const TOKEN_SECRET = process.env.TOKEN_SECRET || crypto.randomBytes(48).toString("hex");
const CIUDADES = ["Trujillo", "Llacuabamba", "Retamas", "Parcoy", "Buldibuyo"];

app.use(cors());
app.use(express.json());
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

const hashPassword = (password, salt = crypto.randomBytes(16).toString("hex")) => `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
const passwordMatches = (password, stored) => {
  const [salt, original] = String(stored || "").split(":");
  if (!salt || !original) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(original, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
};
const signToken = (user) => {
  const payload = Buffer.from(JSON.stringify({ id: user.id, empresa_id: user.empresa_id, rol: user.rol, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", TOKEN_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
};
const requireAdmin = (req, res, next) => {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const [payload, signature] = token.split(".");
    const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(payload || "").digest("base64url");
    if (!signature || signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw new Error();
    const user = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (user.exp < Date.now() || user.rol !== "administrador") throw new Error();
    req.user = user; next();
  } catch { res.status(401).json({ error: "Inicia sesión como administrador." }); }
};

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS empresas (id SERIAL PRIMARY KEY,nombre VARCHAR(160) NOT NULL,ruc VARCHAR(11) NOT NULL UNIQUE,activo BOOLEAN NOT NULL DEFAULT TRUE,creado_en TIMESTAMP NOT NULL DEFAULT NOW());
    CREATE TABLE IF NOT EXISTS usuarios (id SERIAL PRIMARY KEY,nombre VARCHAR(120) NOT NULL,correo VARCHAR(160) NOT NULL UNIQUE,password_hash TEXT NOT NULL,rol VARCHAR(30) NOT NULL DEFAULT 'administrador',activo BOOLEAN NOT NULL DEFAULT TRUE,creado_en TIMESTAMP NOT NULL DEFAULT NOW());
    CREATE TABLE IF NOT EXISTS choferes (id SERIAL PRIMARY KEY,nombre VARCHAR(120) NOT NULL,dni VARCHAR(8) NOT NULL UNIQUE,licencia VARCHAR(30) NOT NULL UNIQUE,celular VARCHAR(15),activo BOOLEAN NOT NULL DEFAULT TRUE,creado_en TIMESTAMP NOT NULL DEFAULT NOW());
    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS empresa_id INTEGER REFERENCES empresas(id);
    ALTER TABLE choferes ADD COLUMN IF NOT EXISTS empresa_id INTEGER REFERENCES empresas(id);
    ALTER TABLE camionetas ADD COLUMN IF NOT EXISTS empresa_id INTEGER REFERENCES empresas(id);
    ALTER TABLE camionetas ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE salidas ADD COLUMN IF NOT EXISTS empresa_id INTEGER REFERENCES empresas(id);
    ALTER TABLE salidas ADD COLUMN IF NOT EXISTS chofer_id INTEGER REFERENCES choferes(id);
    ALTER TABLE salidas ADD COLUMN IF NOT EXISTS estado VARCHAR(20) NOT NULL DEFAULT 'programada';
    CREATE TABLE IF NOT EXISTS salida_destinos (id SERIAL PRIMARY KEY,salida_id INTEGER NOT NULL REFERENCES salidas(id) ON DELETE CASCADE,destino VARCHAR(100) NOT NULL,orden INTEGER NOT NULL DEFAULT 1,precio_delantero NUMERIC(10,2) NOT NULL,precio_trasero NUMERIC(10,2) NOT NULL,UNIQUE(salida_id,destino));
    CREATE TABLE IF NOT EXISTS pagos (id SERIAL PRIMARY KEY,codigo VARCHAR(30) NOT NULL UNIQUE,salida_id INTEGER NOT NULL REFERENCES salidas(id),metodo VARCHAR(20) NOT NULL,monto NUMERIC(10,2) NOT NULL,estado VARCHAR(20) NOT NULL DEFAULT 'pagado',referencia VARCHAR(30),correo VARCHAR(160),celular VARCHAR(15),creado_en TIMESTAMP NOT NULL DEFAULT NOW());
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS asiento_id INTEGER REFERENCES asientos(id);
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS pago_id INTEGER REFERENCES pagos(id);
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS apellido VARCHAR(120);
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS destino VARCHAR(100);
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS precio NUMERIC(10,2);
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS tipo_pasajero VARCHAR(20) NOT NULL DEFAULT 'adulto';
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS tipo_documento VARCHAR(20) NOT NULL DEFAULT 'dni';
    ALTER TABLE reservas ADD COLUMN IF NOT EXISTS fecha_nacimiento DATE;
    UPDATE reservas r SET asiento_id=a.id FROM salidas s JOIN asientos a ON a.camioneta_id=s.camioneta_id WHERE r.salida_id=s.id AND r.asiento_id IS NULL AND a.numero=r.asiento;
    CREATE INDEX IF NOT EXISTS idx_reservas_salida_asiento ON reservas(salida_id,asiento_id);
    CREATE INDEX IF NOT EXISTS idx_pagos_salida ON pagos(salida_id);
    INSERT INTO salida_destinos(salida_id,destino,orden,precio_delantero,precio_trasero) SELECT s.id,s.destino,1,0,0 FROM salidas s WHERE s.destino IS NOT NULL AND NOT EXISTS(SELECT 1 FROM salida_destinos sd WHERE sd.salida_id=s.id);
    UPDATE salida_destinos SET precio_delantero=250,precio_trasero=CASE WHEN destino='Llacuabamba' THEN 200 ELSE 250 END WHERE precio_delantero<=0 OR precio_trasero<=0;
    INSERT INTO empresas(nombre,ruc) SELECT 'Empresa Principal','00000000000' WHERE EXISTS(SELECT 1 FROM usuarios) AND NOT EXISTS(SELECT 1 FROM empresas);
    UPDATE usuarios SET empresa_id=(SELECT id FROM empresas ORDER BY id LIMIT 1) WHERE empresa_id IS NULL;
    UPDATE choferes SET empresa_id=(SELECT id FROM empresas ORDER BY id LIMIT 1) WHERE empresa_id IS NULL;
    UPDATE camionetas SET empresa_id=(SELECT id FROM empresas ORDER BY id LIMIT 1) WHERE empresa_id IS NULL;
    UPDATE salidas s SET empresa_id=COALESCE((SELECT c.empresa_id FROM camionetas c WHERE c.id=s.camioneta_id),(SELECT id FROM empresas ORDER BY id LIMIT 1)) WHERE empresa_id IS NULL;
    CREATE INDEX IF NOT EXISTS idx_usuarios_empresa ON usuarios(empresa_id);
    CREATE INDEX IF NOT EXISTS idx_choferes_empresa ON choferes(empresa_id);
    CREATE INDEX IF NOT EXISTS idx_camionetas_empresa ON camionetas(empresa_id);
    CREATE INDEX IF NOT EXISTS idx_salidas_empresa ON salidas(empresa_id);
  `);
}

app.get("/api/admin/estado-inicial", asyncRoute(async (_req, res) => {
  res.json({ requiereConfiguracion: false, permiteRegistroEmpresa: true });
}));
app.post("/api/empresas/registrar", asyncRoute(async (req, res) => {
  const { empresa_nombre, ruc, nombre, correo, password } = req.body;
  if (!empresa_nombre?.trim() || !/^\d{11}$/.test(ruc || "") || !nombre?.trim() || !/^\S+@\S+\.\S+$/.test(correo || "") || String(password || "").length < 8) return res.status(400).json({ error: "Completa empresa, RUC de 11 dígitos, administrador, correo válido y contraseña de al menos 8 caracteres." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const empresa = await client.query("INSERT INTO empresas(nombre,ruc) VALUES($1,$2) RETURNING id,nombre,ruc", [empresa_nombre.trim(), ruc]);
    const result = await client.query("INSERT INTO usuarios(empresa_id,nombre,correo,password_hash,rol) VALUES($1,$2,$3,$4,'administrador') RETURNING id,empresa_id,nombre,correo,rol", [empresa.rows[0].id,nombre.trim(),correo.trim().toLowerCase(),hashPassword(password)]);
    await client.query("COMMIT");
    res.status(201).json({ usuario: {...result.rows[0], empresa: empresa.rows[0]}, token: signToken(result.rows[0]) });
  } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); }
}));
app.post("/api/admin/login", asyncRoute(async (req, res) => {
  const { correo, password } = req.body;
  const result = await pool.query("SELECT u.*,e.nombre AS empresa_nombre,e.ruc FROM usuarios u JOIN empresas e ON e.id=u.empresa_id WHERE u.correo=$1 AND u.activo=TRUE AND e.activo=TRUE LIMIT 1", [String(correo || "").trim().toLowerCase()]);
  const user = result.rows[0];
  if (!user || !passwordMatches(password, user.password_hash)) return res.status(401).json({ error: "Correo o contraseña incorrectos." });
  res.json({ token: signToken(user), usuario: { id:user.id,empresa_id:user.empresa_id,nombre:user.nombre,correo:user.correo,rol:user.rol,empresa:{nombre:user.empresa_nombre,ruc:user.ruc} } });
}));
app.get("/api/admin/resumen", requireAdmin, asyncRoute(async (req, res) => {
  const [choferes, camionetas, salidas] = await Promise.all([pool.query("SELECT COUNT(*)::int AS total FROM choferes WHERE empresa_id=$1 AND activo=TRUE",[req.user.empresa_id]),pool.query("SELECT COUNT(*)::int AS total FROM camionetas WHERE empresa_id=$1 AND activo=TRUE",[req.user.empresa_id]),pool.query("SELECT COUNT(*)::int AS total FROM salidas WHERE empresa_id=$1 AND fecha >= CURRENT_DATE AND estado='programada'",[req.user.empresa_id])]);
  res.json({ choferes: choferes.rows[0].total, camionetas: camionetas.rows[0].total, salidas: salidas.rows[0].total });
}));
app.get("/api/admin/choferes", requireAdmin, asyncRoute(async (req, res) => { const r=await pool.query("SELECT id,nombre,dni,licencia,celular,activo FROM choferes WHERE empresa_id=$1 AND activo=TRUE ORDER BY nombre",[req.user.empresa_id]); res.json(r.rows); }));
app.post("/api/admin/choferes", requireAdmin, asyncRoute(async (req, res) => {
  const { nombre, dni, licencia, celular } = req.body;
  if (!nombre?.trim() || !/^\d{8}$/.test(dni || "") || !licencia?.trim()) return res.status(400).json({ error: "Completa el nombre, DNI de 8 dígitos y licencia." });
  const r=await pool.query("INSERT INTO choferes(empresa_id,nombre,dni,licencia,celular) VALUES($1,$2,$3,$4,$5) RETURNING *",[req.user.empresa_id,nombre.trim(),dni,licencia.trim().toUpperCase(),celular?.trim()||null]); res.status(201).json(r.rows[0]);
}));
app.put("/api/admin/choferes/:id", requireAdmin, asyncRoute(async (req,res)=>{const {nombre,dni,licencia,celular}=req.body;if(!nombre?.trim()||!/^\d{8}$/.test(dni||"")||!licencia?.trim())return res.status(400).json({error:"Completa el nombre, DNI de 8 dígitos y licencia."});const r=await pool.query("UPDATE choferes SET nombre=$1,dni=$2,licencia=$3,celular=$4 WHERE id=$5 AND empresa_id=$6 RETURNING *",[nombre.trim(),dni,licencia.trim().toUpperCase(),celular?.trim()||null,req.params.id,req.user.empresa_id]);if(!r.rowCount)return res.status(404).json({error:"Chofer no encontrado."});res.json(r.rows[0]);}));
app.delete("/api/admin/choferes/:id", requireAdmin, asyncRoute(async (req,res)=>{const future=await pool.query("SELECT id FROM salidas WHERE chofer_id=$1 AND empresa_id=$2 AND fecha>=CURRENT_DATE AND estado='programada' LIMIT 1",[req.params.id,req.user.empresa_id]);if(future.rowCount)return res.status(409).json({error:"No puedes eliminar este chofer porque tiene una salida futura programada."});const r=await pool.query("UPDATE choferes SET activo=FALSE WHERE id=$1 AND empresa_id=$2 RETURNING id",[req.params.id,req.user.empresa_id]);if(!r.rowCount)return res.status(404).json({error:"Chofer no encontrado."});res.json({mensaje:"Chofer eliminado."});}));
app.get("/api/admin/camionetas", requireAdmin, asyncRoute(async (req, res) => { const r=await pool.query("SELECT id,placa,total_asientos,activo FROM camionetas WHERE empresa_id=$1 AND activo=TRUE ORDER BY placa",[req.user.empresa_id]); res.json(r.rows); }));
app.post("/api/admin/camionetas", requireAdmin, asyncRoute(async (req, res) => {
  const placa=String(req.body.placa||"").trim().toUpperCase(), total=Number(req.body.total_asientos);
  if (!placa || !Number.isInteger(total) || total<2 || total>20) return res.status(400).json({error:"Ingresa una placa y entre 2 y 20 asientos."});
  const client=await pool.connect(); try { await client.query("BEGIN"); const vehicle=await client.query("INSERT INTO camionetas(empresa_id,placa,total_asientos) VALUES($1,$2,$3) RETURNING *",[req.user.empresa_id,placa,total]); for(let numero=1;numero<=total;numero++) await client.query("INSERT INTO asientos(camioneta_id,numero,tipo,estado) VALUES($1,$2,$3,'disponible')",[vehicle.rows[0].id,numero,numero===1?"delantero":"trasero"]); await client.query("COMMIT"); res.status(201).json(vehicle.rows[0]); } catch(e){await client.query("ROLLBACK");throw e;} finally{client.release();}
}));
app.put("/api/admin/camionetas/:id", requireAdmin, asyncRoute(async (req,res)=>{const placa=String(req.body.placa||"").trim().toUpperCase(),total=Number(req.body.total_asientos);if(!placa||!Number.isInteger(total)||total<2||total>20)return res.status(400).json({error:"Ingresa una placa y entre 2 y 20 asientos."});const current=await pool.query("SELECT total_asientos FROM camionetas WHERE id=$1 AND empresa_id=$2",[req.params.id,req.user.empresa_id]);if(!current.rowCount)return res.status(404).json({error:"Camioneta no encontrada."});if(total!==current.rows[0].total_asientos)return res.status(400).json({error:"Por seguridad, la cantidad de asientos no puede cambiarse después de crear la camioneta."});const r=await pool.query("UPDATE camionetas SET placa=$1 WHERE id=$2 AND empresa_id=$3 RETURNING *",[placa,req.params.id,req.user.empresa_id]);res.json(r.rows[0]);}));
app.delete("/api/admin/camionetas/:id", requireAdmin, asyncRoute(async (req,res)=>{const future=await pool.query("SELECT id FROM salidas WHERE camioneta_id=$1 AND empresa_id=$2 AND fecha>=CURRENT_DATE AND estado='programada' LIMIT 1",[req.params.id,req.user.empresa_id]);if(future.rowCount)return res.status(409).json({error:"No puedes eliminar esta camioneta porque tiene una salida futura programada."});const r=await pool.query("UPDATE camionetas SET activo=FALSE WHERE id=$1 AND empresa_id=$2 RETURNING id",[req.params.id,req.user.empresa_id]);if(!r.rowCount)return res.status(404).json({error:"Camioneta no encontrada."});res.json({mensaje:"Camioneta eliminada."});}));
app.get("/api/admin/salidas", requireAdmin, asyncRoute(async (req,res)=>{const r=await pool.query(`SELECT s.id,s.camioneta_id,s.chofer_id,s.origen,s.destino,s.fecha,s.hora,s.estado,c.placa,ch.nombre AS chofer,COALESCE(json_agg(json_build_object('destino',sd.destino,'orden',sd.orden,'precio_delantero',sd.precio_delantero,'precio_trasero',sd.precio_trasero) ORDER BY sd.orden) FILTER(WHERE sd.id IS NOT NULL),'[]') AS destinos FROM salidas s JOIN camionetas c ON c.id=s.camioneta_id LEFT JOIN choferes ch ON ch.id=s.chofer_id LEFT JOIN salida_destinos sd ON sd.salida_id=s.id WHERE s.empresa_id=$1 AND s.estado<>'cancelada' GROUP BY s.id,c.placa,ch.nombre ORDER BY s.fecha DESC,s.hora DESC LIMIT 50`,[req.user.empresa_id]);res.json(r.rows);}));
app.post("/api/admin/salidas", requireAdmin, asyncRoute(async (req,res)=>{
  const {camioneta_id,chofer_id,origen,fecha,hora,destinos}=req.body;
  if(!camioneta_id||!chofer_id||!CIUDADES.includes(origen)||!fecha||!hora||!Array.isArray(destinos)||!destinos.length||destinos.some(d=>!CIUDADES.includes(d.destino)||d.destino===origen||Number(d.precio_delantero)<=0||Number(d.precio_trasero)<=0)||new Set(destinos.map(d=>d.destino)).size!==destinos.length) return res.status(400).json({error:"Selecciona un origen y agrega destinos diferentes con precios válidos."});
  const owned=await pool.query("SELECT c.id FROM camionetas c JOIN choferes ch ON ch.id=$2 AND ch.empresa_id=$1 AND ch.activo=TRUE WHERE c.id=$3 AND c.empresa_id=$1 AND c.activo=TRUE",[req.user.empresa_id,chofer_id,camioneta_id]);
  if(!owned.rowCount) return res.status(403).json({error:"El chofer o la camioneta no pertenece a tu empresa."});
  const conflict=await pool.query("SELECT id FROM salidas WHERE empresa_id=$1 AND fecha=$2 AND hora=$3 AND estado='programada' AND (camioneta_id=$4 OR chofer_id=$5)",[req.user.empresa_id,fecha,hora,camioneta_id,chofer_id]);
  if(conflict.rowCount) return res.status(409).json({error:"El chofer o la camioneta ya tiene una salida en esa fecha y hora."});
  const client=await pool.connect();try{await client.query("BEGIN");const r=await client.query("INSERT INTO salidas(empresa_id,camioneta_id,chofer_id,origen,destino,fecha,hora,estado) VALUES($1,$2,$3,$4,$5,$6,$7,'programada') RETURNING *",[req.user.empresa_id,camioneta_id,chofer_id,origen,destinos[destinos.length-1].destino,fecha,hora]);for(const [i,d] of destinos.entries())await client.query("INSERT INTO salida_destinos(salida_id,destino,orden,precio_delantero,precio_trasero) VALUES($1,$2,$3,$4,$5)",[r.rows[0].id,d.destino,i+1,d.precio_delantero,d.precio_trasero]);await client.query("COMMIT");res.status(201).json(r.rows[0]);}catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
}));
app.put("/api/admin/salidas/:id",requireAdmin,asyncRoute(async(req,res)=>{const {camioneta_id,chofer_id,origen,fecha,hora,destinos}=req.body;if(!camioneta_id||!chofer_id||!CIUDADES.includes(origen)||!fecha||!hora||!Array.isArray(destinos)||!destinos.length||destinos.some(d=>!CIUDADES.includes(d.destino)||d.destino===origen||Number(d.precio_delantero)<=0||Number(d.precio_trasero)<=0)||new Set(destinos.map(d=>d.destino)).size!==destinos.length)return res.status(400).json({error:"Selecciona un origen y agrega destinos diferentes con precios válidos."});const owned=await pool.query("SELECT c.id FROM camionetas c JOIN choferes ch ON ch.id=$2 AND ch.empresa_id=$1 AND ch.activo=TRUE WHERE c.id=$3 AND c.empresa_id=$1 AND c.activo=TRUE",[req.user.empresa_id,chofer_id,camioneta_id]);if(!owned.rowCount)return res.status(403).json({error:"El chofer o la camioneta no pertenece a tu empresa."});const conflict=await pool.query("SELECT id FROM salidas WHERE empresa_id=$1 AND fecha=$2 AND hora=$3 AND id<>$4 AND estado='programada' AND (camioneta_id=$5 OR chofer_id=$6)",[req.user.empresa_id,fecha,hora,req.params.id,camioneta_id,chofer_id]);if(conflict.rowCount)return res.status(409).json({error:"El chofer o la camioneta ya tiene otra salida en esa fecha y hora."});const client=await pool.connect();try{await client.query("BEGIN");const r=await client.query("UPDATE salidas SET camioneta_id=$1,chofer_id=$2,origen=$3,destino=$4,fecha=$5,hora=$6 WHERE id=$7 AND empresa_id=$8 RETURNING *",[camioneta_id,chofer_id,origen,destinos[destinos.length-1].destino,fecha,hora,req.params.id,req.user.empresa_id]);if(!r.rowCount){await client.query("ROLLBACK");return res.status(404).json({error:"Salida no encontrada."});}await client.query("DELETE FROM salida_destinos WHERE salida_id=$1",[req.params.id]);for(const[i,d]of destinos.entries())await client.query("INSERT INTO salida_destinos(salida_id,destino,orden,precio_delantero,precio_trasero) VALUES($1,$2,$3,$4,$5)",[req.params.id,d.destino,i+1,d.precio_delantero,d.precio_trasero]);await client.query("COMMIT");res.json(r.rows[0]);}catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}}));
app.delete("/api/admin/salidas/:id",requireAdmin,asyncRoute(async(req,res)=>{const booked=await pool.query("SELECT id FROM reservas WHERE salida_id=$1 LIMIT 1",[req.params.id]);if(booked.rowCount)return res.status(409).json({error:"No puedes eliminar esta salida porque ya tiene reservas registradas."});const r=await pool.query("UPDATE salidas SET estado='cancelada' WHERE id=$1 AND empresa_id=$2 AND estado<>'cancelada' RETURNING id",[req.params.id,req.user.empresa_id]);if(!r.rowCount)return res.status(404).json({error:"Salida no encontrada."});res.json({mensaje:"Salida eliminada."});}));
app.get("/api/buscarViajes", asyncRoute(async (req,res)=>{const {origen,destino,fecha}=req.query;const r=await pool.query(`SELECT s.id,s.camioneta_id,s.origen,sd.destino,s.hora,e.nombre AS empresa,e.ruc,sd.precio_delantero,sd.precio_trasero,COUNT(a.id) FILTER (WHERE r.id IS NULL) AS disponibles,COUNT(a.id) FILTER (WHERE a.tipo='delantero' AND r.id IS NULL) AS delanteros,COUNT(a.id) FILTER (WHERE a.tipo='trasero' AND r.id IS NULL) AS traseros FROM salidas s JOIN salida_destinos sd ON sd.salida_id=s.id AND sd.destino=$2 JOIN empresas e ON e.id=s.empresa_id AND e.activo=TRUE JOIN asientos a ON a.camioneta_id=s.camioneta_id LEFT JOIN reservas r ON r.salida_id=s.id AND r.asiento_id=a.id WHERE s.origen=$1 AND s.fecha=$3 AND s.estado='programada' GROUP BY s.id,e.id,sd.id`,[origen,destino,fecha]);res.json(r.rows);}));

app.get("/api/viajes/:id/asientos", asyncRoute(async (req,res)=>{
  const destino=String(req.query.destino||"").trim();
  if(!destino)return res.status(400).json({error:"Selecciona un destino para consultar los asientos."});
  const r=await pool.query(`
    SELECT s.id,s.origen,s.fecha,s.hora,s.camioneta_id,c.placa,c.total_asientos,
      e.nombre AS empresa,sd.destino,sd.precio_delantero,sd.precio_trasero,
      COALESCE(json_agg(json_build_object('id',a.id,'numero',a.numero,'tipo',a.tipo,'estado',CASE WHEN r.id IS NULL THEN 'disponible' ELSE 'ocupado' END) ORDER BY a.numero) FILTER(WHERE a.id IS NOT NULL),'[]') AS asientos
    FROM salidas s
    JOIN salida_destinos sd ON sd.salida_id=s.id AND sd.destino=$2
    JOIN camionetas c ON c.id=s.camioneta_id AND c.activo=TRUE
    JOIN empresas e ON e.id=s.empresa_id AND e.activo=TRUE
    LEFT JOIN asientos a ON a.camioneta_id=c.id
    LEFT JOIN reservas r ON r.salida_id=s.id AND r.asiento_id=a.id
    WHERE s.id=$1 AND s.estado='programada'
    GROUP BY s.id,c.id,e.id,sd.id
  `,[req.params.id,destino]);
  if(!r.rowCount)return res.status(404).json({error:"El viaje seleccionado ya no está disponible."});
  res.json(r.rows[0]);
}));

app.post("/api/reservas/confirmar", asyncRoute(async (req,res)=>{
  const {salida_id,destino,asiento_ids,pasajeros,contacto,metodo_pago,referencia}=req.body;
  const ids=Array.isArray(asiento_ids)?asiento_ids.map(Number):[];
  const metodo=String(metodo_pago||"").toLowerCase();
  const correo=String(contacto?.correo||"").trim().toLowerCase();
  const celular=String(contacto?.celular||"").trim();
  if(!salida_id||!CIUDADES.includes(destino)||!ids.length||new Set(ids).size!==ids.length||!Array.isArray(pasajeros)||pasajeros.length!==ids.length)return res.status(400).json({error:"La información de la reserva está incompleta."});
  const pasajeroInvalido=pasajeros.some(p=>{const tipo=String(p.tipo_pasajero||"adulto"),documento=String(p.tipo_documento||"dni"),numero=String(p.dni||"").toUpperCase(),fecha=String(p.fecha_nacimiento||"");if(!["adulto","menor"].includes(tipo)||!["dni","partida","pasaporte"].includes(documento)||!String(p.nombre||"").trim()||!String(p.apellido||"").trim())return true;if(documento==="dni"?!/^\d{8}$/.test(numero):!/^[A-Z0-9-]{5,20}$/.test(numero))return true;if(tipo==="menor"){const nacimiento=new Date(`${fecha}T00:00:00Z`),hoy=new Date();if(Number.isNaN(nacimiento.getTime())||nacimiento>hoy)return true;let edad=hoy.getUTCFullYear()-nacimiento.getUTCFullYear();if(hoy.getUTCMonth()<nacimiento.getUTCMonth()||(hoy.getUTCMonth()===nacimiento.getUTCMonth()&&hoy.getUTCDate()<nacimiento.getUTCDate()))edad--;if(edad<0||edad>=18)return true}return false});
  if(pasajeroInvalido)return res.status(400).json({error:"Revisa los datos y documentos de todos los pasajeros."});
  if(!/^\S+@\S+\.\S+$/.test(correo)||!/^\d{9}$/.test(celular))return res.status(400).json({error:"Ingresa un correo y celular válidos."});
  if(!["tarjeta","yape","plin"].includes(metodo))return res.status(400).json({error:"Selecciona un medio de pago válido."});
  if(metodo==="tarjeta"&&!/^\d{4}$/.test(String(referencia||"")))return res.status(400).json({error:"Los datos de la tarjeta no son válidos."});
  if(metodo!=="tarjeta"&&!/^\d{6,12}$/.test(String(referencia||"")))return res.status(400).json({error:"Ingresa un código de operación válido."});
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    const viaje=await client.query(`SELECT s.id,s.camioneta_id,s.estado,sd.precio_delantero,sd.precio_trasero FROM salidas s JOIN salida_destinos sd ON sd.salida_id=s.id AND sd.destino=$2 WHERE s.id=$1 AND s.estado='programada' FOR UPDATE OF s`,[salida_id,destino]);
    if(!viaje.rowCount){await client.query("ROLLBACK");return res.status(404).json({error:"La salida seleccionada ya no está disponible."});}
    const seats=await client.query("SELECT id,numero,tipo FROM asientos WHERE camioneta_id=$1 AND id=ANY($2::int[]) ORDER BY numero FOR UPDATE",[viaje.rows[0].camioneta_id,ids]);
    if(seats.rowCount!==ids.length){await client.query("ROLLBACK");return res.status(400).json({error:"Uno de los asientos seleccionados no pertenece a esta camioneta."});}
    const occupied=await client.query("SELECT asiento_id FROM reservas WHERE salida_id=$1 AND asiento_id=ANY($2::int[]) LIMIT 1",[salida_id,ids]);
    if(occupied.rowCount){await client.query("ROLLBACK");return res.status(409).json({error:"Uno de los asientos acaba de ser reservado. Regresa y selecciona otro."});}
    const seatById=new Map(seats.rows.map(seat=>[Number(seat.id),seat]));
    const delantero=Number(viaje.rows[0].precio_delantero),trasero=Number(viaje.rows[0].precio_trasero);
    const total=ids.reduce((sum,id)=>sum+(seatById.get(id)?.tipo==="delantero"?delantero:trasero),0);
    const codigo=`RV-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const pago=await client.query("INSERT INTO pagos(codigo,salida_id,metodo,monto,estado,referencia,correo,celular) VALUES($1,$2,$3,$4,'pagado',$5,$6,$7) RETURNING id,codigo,metodo,monto,estado,creado_en",[codigo,salida_id,metodo,total,String(referencia),correo,celular]);
    for(let index=0;index<ids.length;index++){
      const id=ids[index],seat=seatById.get(id),pasajero=pasajeros[index];
      const precio=seat.tipo==="delantero"?delantero:trasero;
      await client.query("INSERT INTO reservas(salida_id,asiento,asiento_id,dni,nombre,apellido,celular,destino,precio,pago_id,tipo_pasajero,tipo_documento,fecha_nacimiento) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)",[salida_id,seat.numero,id,String(pasajero.dni).toUpperCase(),String(pasajero.nombre).trim(),String(pasajero.apellido).trim(),celular,destino,precio,pago.rows[0].id,String(pasajero.tipo_pasajero||"adulto"),String(pasajero.tipo_documento||"dni"),pasajero.tipo_pasajero==="menor"?pasajero.fecha_nacimiento:null]);
    }
    await client.query("COMMIT");
    res.status(201).json({mensaje:"Pago y reserva confirmados.",reserva:{codigo:pago.rows[0].codigo,metodo:pago.rows[0].metodo,total:Number(pago.rows[0].monto),fecha:pago.rows[0].creado_en,asientos:seats.rows.map(s=>s.numero)}});
  }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
}));

app.use((error,_req,res,_next)=>{console.error(error);if(error.code==="23505")return res.status(409).json({error:"Ya existe un registro con esos datos."});if(error.code==="23503")return res.status(400).json({error:"El chofer o la camioneta seleccionada no existe."});res.status(500).json({error:"Ocurrió un error en el servidor."});});
let expirationTimer; ensureSchema().then(()=>{app.listen(PORT,()=>console.log(`Servidor corriendo en http://localhost:${PORT}`));expirationTimer=setInterval(()=>pool.query("UPDATE asientos SET estado='disponible',reserva_expira=NULL WHERE estado='reservado' AND reserva_expira < NOW()").catch(console.error),300000);}).catch(error=>{console.error("No se pudo preparar la base de datos:",error);process.exit(1);});
process.on("SIGTERM",()=>{clearInterval(expirationTimer);pool.end();});
