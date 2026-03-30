const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "transporte",
  password: "",
  port: ,
});

module.exports = pool;
