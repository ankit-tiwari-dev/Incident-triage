import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from "./db/index.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";

dotenv.config({
  path: './.env'
});

const app = express();
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';

app.use(cors({
  origin: corsOrigin,
  credentials: true
}));

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));

app.use('/api/incidents', incidentRoutes);
app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(process.env.PORT || 5000, () => {
      console.log(`Server is running at port : ${process.env.PORT || 5000}`);
    });
  })
  .catch((err) => {
    console.log("MONGO db connection failed !!! ", err);
  });
