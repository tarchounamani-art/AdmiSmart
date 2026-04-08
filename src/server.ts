import "reflect-metadata";
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

import express from "express";
import cookieParser from "cookie-parser";
import { AppDataSource } from "./data-source";
import userRoutes from "./routes/userRoutes";
import roleRoutes from "./routes/roleRoutes";
import authRoutes from "./routes/authRoutes";
import passport from "./entity/passport";
import testLanguageRoutes from "./routes/testLanguageRoutes";
import testConfigRoutes from "./routes/testConfigRoutes";

const app = express();

const cors = require('cors');
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
  ],
  credentials: true,
}));

// Log incoming requests for debugging routing issues
app.use((req, _res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

// API routes
app.use("/AdmiSmart/users",  userRoutes);
app.use("/AdmiSmart/roles",  roleRoutes);

// Auth routes (login/register)
app.use("/AdmiSmart/auth", authRoutes);



// Config routes
app.use("/AdmiSmart/test_config", testConfigRoutes);

app.use("/AdmiSmart/test_CECRL/", testLanguageRoutes);





AppDataSource.initialize()
    .then(() => {
        console.log("Data Source initialized");

      //  app.use("/AdmiSmart", userRoutes);
        app.listen(3000, () => console.log("Backend running on http://localhost:3000/AdmiSmart"));
    })
    .catch((err: any)=> {
        console.error("Error initializing data source:", err);
    });