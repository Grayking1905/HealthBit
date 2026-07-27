import 'dotenv/config';

import { createApp } from './app.js';
import { config } from './config.js';
import { initDb } from './db/index.js';
import os from 'node:os';

const app = createApp();

await initDb();

app.listen(config.port, '0.0.0.0', () => {
  const lanAddresses = Object.values(os.networkInterfaces())
    .flatMap(interfaces => interfaces ?? [])
    .filter(
      details =>
        details.family === 'IPv4' && !details.internal && details.address,
    )
    .map(details => details.address);

  console.log(`Healthbit API listening on http://localhost:${config.port}`);
  console.log(`API base: http://localhost:${config.port}/api/v1`);
  console.log(
    `MySQL: ${config.mysql.user}@${config.mysql.host}:${config.mysql.port}/${config.mysql.database}`,
  );

  for (const address of lanAddresses) {
    console.log(`Device access: http://${address}:${config.port}/api/v1`);
  }
});
