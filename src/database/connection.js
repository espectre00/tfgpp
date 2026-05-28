const { Pool, types } = require('pg');

const POSTGRES_DIALECT = 'postgres';

let postgresAdapterPromise;
let postgresPool;

types.setTypeParser(20, (value) => Number(value));
types.setTypeParser(1700, (value) => Number(value));

function getPostgresSslConfig() {
  if (String(process.env.DATABASE_SSL || '').trim().toLowerCase() === 'false') {
    return false;
  }

  return {
    rejectUnauthorized: false,
  };
}

function createPostgresPool({ connectionString, max } = {}) {
  if (!connectionString) {
    throw new Error('Se requiere una cadena de conexion de Postgres.');
  }

  return new Pool({
    connectionString,
    ssl: getPostgresSslConfig(),
    max: max || 10,
  });
}

function getDbDialect() {
  return POSTGRES_DIALECT;
}

function convertPlaceholders(sql) {
  let parameterIndex = 0;
  return sql.replace(/\?/g, () => `$${++parameterIndex}`);
}

function createPostgresAdapter(queryable) {
  return {
    dialect: POSTGRES_DIALECT,
    async query(sql, params = []) {
      const text = params.length ? convertPlaceholders(sql) : sql;
      return queryable.query({ text, values: params });
    },
    async get(sql, params = []) {
      const result = await this.query(sql, params);
      return result.rows[0];
    },
    async all(sql, params = []) {
      const result = await this.query(sql, params);
      return result.rows;
    },
    async run(sql, params = []) {
      const result = await this.query(sql, params);
      const firstRow = result.rows[0] || null;

      return {
        changes: result.rowCount,
        lastID: firstRow && typeof firstRow.id !== 'undefined' ? firstRow.id : null,
        rows: result.rows,
      };
    },
    async exec(sql) {
      await queryable.query(sql);
    },
    async transaction(callback) {
      if (typeof queryable.connect !== 'function') {
        return callback(this);
      }

      const client = await queryable.connect();
      const transactionDb = createPostgresAdapter(client);

      try {
        await client.query('BEGIN');
        const result = await callback(transactionDb);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

function getPostgresPool() {
  if (!postgresPool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL es obligatorio para iniciar la aplicacion.');
    }

    postgresPool = createPostgresPool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX) || 10,
    });
  }

  return postgresPool;
}

async function getDb() {
  if (!postgresAdapterPromise) {
    postgresAdapterPromise = Promise.resolve(createPostgresAdapter(getPostgresPool()));
  }

  return postgresAdapterPromise;
}

async function ensureDatabaseReady() {
  await getPostgresPool().query('SELECT 1');
  return POSTGRES_DIALECT;
}

async function closeDb() {
  if (postgresPool) {
    await postgresPool.end();
    postgresPool = undefined;
    postgresAdapterPromise = undefined;
  }
}

module.exports = {
  closeDb,
  createPostgresPool,
  ensureDatabaseReady,
  getDbDialect,
  getDb,
  getPostgresPool,
};
