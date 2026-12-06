import 'dotenv/config';
import { Client } from 'pg';

async function createDatabase() {
  const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: 'postgres',
  });

  const databaseName = process.env.DB_NAME;

  await client.connect();

  try {
    const result = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );

    if (result.rowCount === 0) {
      await client.query(
        `CREATE DATABASE "${databaseName}"`,
      );

      console.log(`Database ${databaseName} created.`);
    } else {
      console.log(`Database ${databaseName} already exists.`);
    }
  } finally {
    await client.end();
  }
}

createDatabase().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});