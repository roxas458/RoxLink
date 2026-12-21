import {readFile} from 'node:fs/promises';
export async function initializeDatabase(db){
const migrationClient=await db.connect();
try {
  await migrationClient.query('SELECT pg_advisory_lock(202602)');
  await migrationClient.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/002.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/003.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/004.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/005.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/006.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/007.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/008.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/009.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/010.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/011.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/012.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/013.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/014.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/015.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/016.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/017.sql',import.meta.url),'utf8'));
  await migrationClient.query(await readFile(new URL('./migrations/018.sql',import.meta.url),'utf8'));
  console.log('Database initialized');
} catch(err) {
  await migrationClient.query('ROLLBACK').catch(()=>{});
  throw err;
} finally {
  await migrationClient.query('SELECT pg_advisory_unlock(202602)').catch(()=>{});
  migrationClient.release();
}
}
