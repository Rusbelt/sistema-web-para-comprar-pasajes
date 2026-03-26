const express = require("express");
const cors = require("cors");
const pool = require("./db");
const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/buscarViajes", async (req, res) => {

  const { origen, destino, fecha } = req.query;

  const result = await pool.query(`
    SELECT 
      s.id,
      c.placa,
      s.hora,
      c.total_asientos - COUNT(r.id) AS disponibles
    FROM salidas s
    JOIN camionetas c ON s.camioneta_id = c.id
    LEFT JOIN reservas r ON r.salida_id = s.id
   WHERE LOWER(s.origen) = LOWER($1)
  AND LOWER(s.destino) = LOWER($2)
  AND s.fecha = $3
    GROUP BY s.id, c.placa, s.hora, c.total_asientos
  `, [origen, destino, fecha]);

  res.json(result.rows);
});

app.listen(3000, () => {
  console.log("Servidor corriendo en http://localhost:3000");
});
