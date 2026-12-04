// Рукописная точка входа: hsjs-scaffold --force перезаписывает index.ts,
// поэтому контейнер и продакшен запускают этот файл.

import { MeetingTypesImpl } from "./controllers/meeting-types.js";
import { MeetingsImpl } from "./controllers/meetings.js";
import { createStore } from "./controllers/store.js";

import { createBookingServiceRouter } from "./generated/http/router.js";

import express from "express";

import morgan from "morgan";

import { addSwaggerUi } from "./swagger-ui.js";

const store = createStore();

const router = createBookingServiceRouter(
  new MeetingTypesImpl(store),
  new MeetingsImpl(store),
);

const PORT = process.env.PORT || 3000;

const app = express();

app.use(morgan("dev"));

const SWAGGER_UI_PATH = process.env.SWAGGER_UI_PATH || "/.api-docs";

addSwaggerUi(SWAGGER_UI_PATH, app);

const FRONTEND_DIR = process.env.FRONTEND_DIR;
if (FRONTEND_DIR) {
  app.use(express.static(FRONTEND_DIR));
}

app.use(router.expressMiddleware);

if (FRONTEND_DIR) {
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/.api-docs")) {
      next();
      return;
    }
    res.sendFile("index.html", { root: FRONTEND_DIR });
  });
}

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
  console.log(
    `API documentation is available at http://localhost:${PORT}${SWAGGER_UI_PATH}`,
  );
});
