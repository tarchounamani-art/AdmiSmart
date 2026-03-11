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

const app = express();
app.use(express.json());
app.use(cookieParser());

// Serve static frontend pages (register/login)
app.use("/AdmiSmart" ,express.static(path.join(__dirname, "../public")));

// Home page
app.get("/AdmiSmart", (_req, res) => {
    res.send("Welcome to AdmiSmart API 🚀");
});


app.use("/AdmiSmart/users",  userRoutes);
app.use("/AdmiSmart/roles",  roleRoutes);

// Auth routes (login/register)
app.use("/AdmiSmart/auth", authRoutes);


AppDataSource.initialize()
    .then(() => {
        console.log("Data Source initialized");

      //  app.use("/AdmiSmart", userRoutes);
        app.listen(3000, () => console.log("Server running on port 3000"));
    })
    .catch((err: any)=> {
        console.error("Error initializing data source:", err);
    });