import { config } from './config.ts';
import { openDb, SCHEMA } from './db.ts';
import { seed } from './seed.ts';
import { createApp } from './app.ts';

const db = openDb(config.dbPath);
db.exec(SCHEMA);
seed(db);

createApp(db).listen(config.port, () => {
  console.log(`Demo payments app listening on http://localhost:${config.port} (FAKE DATA ONLY)`);
});
