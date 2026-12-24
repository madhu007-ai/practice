const { Pool } = require("pg");

const pool = new Pool(); // reads the PG settings from .env

module.exports = pool;