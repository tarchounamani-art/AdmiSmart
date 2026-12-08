"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express_1 = __importDefault(require("express"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const node_assert_1 = require("node:assert");
const node_test_1 = require("node:test");
const MainTestEvaluationStatus_1 = require("../enums/MainTestEvaluationStatus");
const MainTestEvaluationService_1 = require("../services/Test/MainTestEvaluationService");
const mainTestRoutes_1 = __importDefault(require("./mainTestRoutes"));
const serviceMock = MainTestEvaluationService_1.mainTestEvaluationService;
const originalMethods = {
    evaluate: serviceMock.evaluate,
    retry: serviceMock.retry,
    getEvaluation: serviceMock.getEvaluation,
    submitJuryEvaluation: serviceMock.submitJuryEvaluation,
};
const app = (0, express_1.default)();
let server;
let baseUrl = "";
let serviceCalls = [];
const evaluation = {
    sessionId: 41,
    evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
    globalScore: 86,
    questionResults: [],
    criterionScores: [],
    dimensionScores: [],
    strengths: ["Relevant examples."],
    improvements: [],
    juryStatus: "PENDING",
};
function token(role, userId = 12) {
    return jsonwebtoken_1.default.sign({ role, userId }, process.env.JWT_SECRET || "default_secret");
}
async function request(path, options = {}) {
    const headers = {};
    if (options.role)
        headers.Cookie = `token=${token(options.role, options.userId)}`;
    if (options.body !== undefined)
        headers["Content-Type"] = "application/json";
    return fetch(`${baseUrl}${path}`, {
        method: options.method ?? "GET",
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
}
(0, node_test_1.before)(async () => {
    app.use(express_1.default.json());
    app.use((0, cookie_parser_1.default)());
    app.use("/main-test", mainTestRoutes_1.default);
    await new Promise((resolve) => {
        server = app.listen(0, () => resolve());
    });
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});
(0, node_test_1.after)(async () => {
    await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    });
});
(0, node_test_1.beforeEach)(() => {
    serviceCalls = [];
    serviceMock.evaluate = async (...args) => {
        serviceCalls.push({ method: "evaluate", args });
        return evaluation;
    };
    serviceMock.retry = async (...args) => {
        serviceCalls.push({ method: "retry", args });
        return evaluation;
    };
    serviceMock.getEvaluation = async (...args) => {
        serviceCalls.push({ method: "getEvaluation", args });
        return evaluation;
    };
    serviceMock.submitJuryEvaluation = async (...args) => {
        serviceCalls.push({ method: "submitJuryEvaluation", args });
        return { ...evaluation, juryStatus: "EVALUATED" };
    };
});
(0, node_test_1.afterEach)(() => {
    serviceMock.evaluate = originalMethods.evaluate;
    serviceMock.retry = originalMethods.retry;
    serviceMock.getEvaluation = originalMethods.getEvaluation;
    serviceMock.submitJuryEvaluation = originalMethods.submitJuryEvaluation;
});
(0, node_test_1.test)("POST evaluate authenticates a candidate and returns the evaluation contract", async () => {
    const response = await request("/main-test/sessions/41/evaluate", {
        method: "POST",
        role: "CANDIDAT",
    });
    const body = await response.json();
    node_assert_1.strict.equal(response.status, 200);
    node_assert_1.strict.deepEqual(Object.keys(body).sort(), [
        "criterionScores", "dimensionScores", "evaluatedAt", "evaluationStatus", "globalScore", "improvements",
        "juryComment", "juryScore", "juryStatus", "questionResults", "sessionId", "strengths",
    ]);
    node_assert_1.strict.equal(body.sessionId, 41);
    node_assert_1.strict.equal(serviceCalls[0].method, "evaluate");
    node_assert_1.strict.deepEqual(serviceCalls[0].args, [41, 12]);
});
(0, node_test_1.test)("GET evaluation allows a candidate result lookup and forwards authenticated ownership", async () => {
    const response = await request("/main-test/sessions/41/evaluation", { role: "CANDIDAT", userId: 19 });
    const body = await response.json();
    node_assert_1.strict.equal(response.status, 200);
    node_assert_1.strict.equal(body.globalScore, 86);
    node_assert_1.strict.deepEqual(serviceCalls[0].args, [41, 19, "CANDIDAT"]);
});
(0, node_test_1.test)("POST evaluation retry is restricted to candidates and calls the retry workflow", async () => {
    const denied = await request("/main-test/sessions/41/evaluation/retry", {
        method: "POST",
        role: "JURY",
    });
    node_assert_1.strict.equal(denied.status, 403);
    const allowed = await request("/main-test/sessions/41/evaluation/retry", {
        method: "POST",
        role: "CANDIDAT",
    });
    node_assert_1.strict.equal(allowed.status, 200);
    node_assert_1.strict.equal(serviceCalls[0].method, "retry");
});
(0, node_test_1.test)("POST jury evaluation rejects candidate access and accepts a validated jury request", async () => {
    const denied = await request("/main-test/sessions/41/evaluation/jury", {
        method: "POST",
        role: "CANDIDAT",
        body: { action: "VALIDATE" },
    });
    node_assert_1.strict.equal(denied.status, 403);
    const allowed = await request("/main-test/sessions/41/evaluation/jury", {
        method: "POST",
        role: "JURY",
        body: { action: "EVALUATE", score: 91, comment: "Reviewed by the panel." },
    });
    const body = await allowed.json();
    node_assert_1.strict.equal(allowed.status, 200);
    node_assert_1.strict.equal(body.juryStatus, "EVALUATED");
    node_assert_1.strict.equal(serviceCalls[0].method, "submitJuryEvaluation");
    node_assert_1.strict.deepEqual(serviceCalls[0].args, [41, 12, "JURY", {
            action: "EVALUATE",
            score: 91,
            comment: "Reviewed by the panel.",
        }]);
});
(0, node_test_1.test)("rejects malformed IDs, jury bodies, and unauthenticated requests", async () => {
    const invalidId = await request("/main-test/sessions/not-an-id/evaluation", { role: "JURY" });
    node_assert_1.strict.equal(invalidId.status, 400);
    const invalidBody = await request("/main-test/sessions/41/evaluation/jury", {
        method: "POST",
        role: "JURY",
        body: { action: "EVALUATE", score: 101 },
    });
    node_assert_1.strict.equal(invalidBody.status, 400);
    const unauthenticated = await request("/main-test/sessions/41/evaluation");
    node_assert_1.strict.equal(unauthenticated.status, 401);
    node_assert_1.strict.equal(serviceCalls.length, 0);
});
