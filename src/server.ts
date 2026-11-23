import "reflect-metadata";
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

import express from "express";
import cookieParser from "cookie-parser";
import { AppDataSource } from "./data-source";
import { seedInitialData } from "./seed/adminSeed";
import userRoutes from "./routes/userRoutes";
import roleRoutes from "./routes/roleRoutes";
import authRoutes from "./routes/authRoutes";
import passport from "./entity/passport";
import testRoutes from "./routes/testRoutes";
import mainTestRoutes from "./routes/mainTestRoutes";
import testConfigRoutes from "./routes/ConfigRoutes";
import configMainRoutes from "./routes/ConfigMainRoutes";
import rubricCriterionRoutes from "./routes/rubricCriterionRoutes";
import programRoutes from "./routes/programRoutes";
import dimensionRoutes from "./routes/dimensionRoutes";
import criterionRoutes from "./routes/criterionRoutes";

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
app.use("/AdmiSmart/users", userRoutes);
app.use("/AdmiSmart/roles", roleRoutes);

// Auth routes (login/register)
app.use("/AdmiSmart/auth", authRoutes);



// Config routes
app.use("/AdmiSmart/test_config", testConfigRoutes);
app.use("/AdmiSmart/config_main", configMainRoutes);
app.use("/AdmiSmart/rubric-criteria", rubricCriterionRoutes);
app.use("/AdmiSmart/programs", programRoutes);
app.use("/AdmiSmart/dimensions", dimensionRoutes);
app.use("/AdmiSmart/criteria", criterionRoutes);

app.use("/AdmiSmart/test_CECRL/", testRoutes);
app.use("/AdmiSmart/main-test", mainTestRoutes);




AppDataSource.initialize()
  .then(async () => {
    await seedInitialData();
    console.log("Data Source initialized");

    //  app.use("/AdmiSmart", userRoutes);
    app.listen(3000, () => console.log("Backend running on http://localhost:3000/AdmiSmart"));
  })
  .catch((err: any) => {
    console.error("Error initializing data source:", err);
  });