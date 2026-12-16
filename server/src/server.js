const app = require('./app');
const env = require('./config/env');
const { initDb } = require('./db/init');

initDb()
  .then(() => {
    app.listen(env.port, () => {
      console.log(`Sweety API listening on http://localhost:${env.port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database on startup:', err.message);
    process.exit(1);
  });
