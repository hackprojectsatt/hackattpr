import { createStandaloneBackendApp } from './app.ts';
import { env } from './config/env.ts';

const app = createStandaloneBackendApp();
const port = Number(process.env.PORT || env.port || 8080);

app.listen(port, '0.0.0.0', () => {
  console.log(`SCALE MAP backend listening on http://0.0.0.0:${port}`);
});
