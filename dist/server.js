"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, "../.env"), override: true });
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const data_source_1 = require("./data-source");
const adminSeed_1 = require("./seed/adminSeed");
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const roleRoutes_1 = __importDefault(require("./routes/roleRoutes"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const passport_1 = __importDefault(require("./entity/passport"));
const testRoutes_1 = __importDefault(require("./routes/testRoutes"));
const mainTestRoutes_1 = __importDefault(require("./routes/mainTestRoutes"));
const ConfigRoutes_1 = __importDefault(require("./routes/ConfigRoutes"));
const ConfigMainRoutes_1 = __importDefault(require("./routes/ConfigMainRoutes"));
const rubricCriterionRoutes_1 = __importDefault(require("./routes/rubricCriterionRoutes"));
const programRoutes_1 = __importDefault(require("./routes/programRoutes"));
const dimensionRoutes_1 = __importDefault(require("./routes/dimensionRoutes"));
const criterionRoutes_1 = __importDefault(require("./routes/criterionRoutes"));
const app = (0, express_1.default)();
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
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
app.use(passport_1.default.initialize());
// API routes
app.use("/AdmiSmart/users", userRoutes_1.default);
app.use("/AdmiSmart/roles", roleRoutes_1.default);
// Auth routes (login/register)
app.use("/AdmiSmart/auth", authRoutes_1.default);
// Config routes
app.use("/AdmiSmart/test_config", ConfigRoutes_1.default);
app.use("/AdmiSmart/config_main", ConfigMainRoutes_1.default);
app.use("/AdmiSmart/rubric-criteria", rubricCriterionRoutes_1.default);
app.use("/AdmiSmart/programs", programRoutes_1.default);
app.use("/AdmiSmart/dimensions", dimensionRoutes_1.default);
app.use("/AdmiSmart/criteria", criterionRoutes_1.default);
app.use("/AdmiSmart/test_CECRL/", testRoutes_1.default);
app.use("/AdmiSmart/main-test", mainTestRoutes_1.default);
data_source_1.AppDataSource.initialize()
    .then(async () => {
    await (0, adminSeed_1.seedInitialData)();
    console.log("Data Source initialized");
    //  app.use("/AdmiSmart", userRoutes);
    app.listen(3000, () => console.log("Backend running on http://localhost:3000/AdmiSmart"));
})
    .catch((err) => {
    console.error("Error initializing data source:", err);
});
