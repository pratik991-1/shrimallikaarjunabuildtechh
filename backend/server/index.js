import 'dotenv/config';
import app from './app.js';
import { APP_NAME } from './constants/brand.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`${APP_NAME} API running at http://localhost:${PORT}/api`);
});
