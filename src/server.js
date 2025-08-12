// server.js
import express from "express";
import dotenv from "dotenv";
import ratelimiter from "./config/upstash.js"; // Upstash Ratelimit nesnesi
import { initDB } from "./config/db.js";
import transactionsRoute from "./routes/transactionsRoute.js";
import job from "./config/cron.js";

dotenv.config();

const app = express();

if(process.env.NODE_END==="production") job.start()

// ---- RATE LIMIT MIDDLEWARE ----
app.use(async (req, res, next) => {
  try {
    const key = req.ip || "global";            // istersen user_id ile de anahtarlayabilirsin
    const { success } = await ratelimiter.limit(key);
    if (!success) {
      return res.status(429).json({ message: "Too many requests, please try again later." });
    }
    next();
  } catch (e) {
    console.log("Rate limit error:", e);
    next(); // rate limit arızasında trafiği tamamen kesmeyelim
  }
});
// --------------------------------

app.use(express.json());

const PORT = process.env.PORT || 5001;

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});



app.use("/api/transactions",transactionsRoute);


initDB().then(() => {
  app.listen(PORT, () => console.log("Service is up and running on PORT:", PORT));
});