import { app } from "../server/src/app.js";
import { config, assertConfig } from "../server/src/config/env.js";
import { connectDatabase } from "../server/src/config/db.js";

let databaseReady;

export default async function handler(req, res) {
  try {
    assertConfig();

    if (!databaseReady) { 
      databaseReady = connectDatabase(config.mongoUri).catch((error) => {
        databaseReady = undefined;
        throw error;
      });
    }

    await databaseReady;
    return app(req, res);
  } catch (error) {
    console.error("API startup error:", error.message);

    return res.status(500).json({
      message: "Server temporarily unavailable"
    });
  }
}
