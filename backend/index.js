const express = require("express");
const cors = require("cors");
const pool = require("./db");
const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/buscarViajes", async (req,res)=>{

  const { origen, destino, fecha } = req.query;

  const result = await pool.query(`

    SELECT
    s.id,
    s.camioneta_id,
    s.origen,
    s.destino,
    s.hora,

    COUNT(a.id) FILTER (WHERE a.estado='disponible')
    AS disponibles,

    COUNT(a.id) FILTER (
      WHERE a.tipo='delantero'
      AND a.estado='disponible'
    ) AS delanteros,

    COUNT(a.id) FILTER (
      WHERE a.tipo='trasero'
      AND a.estado='disponible'
    ) AS traseros

    FROM salidas s
    JOIN asientos a
    ON a.camioneta_id = s.camioneta_id

    WHERE s.origen=$1
    AND s.destino=$2
    AND s.fecha=$3

    GROUP BY s.id

  `,[origen,destino,fecha]);

  res.json(result.rows);

});

app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});
setInterval(async () => {
  try {

    await pool.query(`
      UPDATE asientos
      SET estado='disponible',
      reserva_expira=NULL
      WHERE estado='reservado'
      AND reserva_expira < NOW()
    `);

    console.log("✅ Reservas expiradas liberadas");

  } catch(err) {
    console.log(err);
  }

}, 300000); // 5 minutos