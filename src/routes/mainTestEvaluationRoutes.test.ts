import cookieParser from "cookie-parser";
import express from "express";
import jwt from "jsonwebtoken";
import { strict as assert } from "node:assert";
import { AddressInfo } from "node:net";
import { after, afterEach, before, beforeEach, test } from "node:test";
import { MainTestEvaluationStatus } from "../enums/MainTestEvaluationStatus";
import { mainTestEvaluationService } from "../services/Test/MainTestEvaluationService";
import mainTestRoutes from "./mainTestRoutes";

const serviceMock = mainTestEvaluationService as any;
const originalMethods = {
  evaluate: serviceMock.evaluate,
  retry: serviceMock.retry,
  getEvaluation: serviceMock.getEvaluation,
  submitJuryEvaluation: serviceMock.submitJuryEvaluation,
};
const app = express();
let server: ReturnType<typeof app.listen>;
let baseUrl = "";
let serviceCalls: Array<{ method: string; args: unknown[] }> = [];

const evaluation = {
  sessionId: 41,
  evaluationStatus: MainTestEvaluationStatus.COMPLETED,
  globalScore: 86,
  questionResults: [],
  criterionScores: [],
  dimensionScores: [],
  strengths: ["Relevant examples."],
  improvements: [],
  juryStatus: "PENDING",
};

function token(role: string, userId = 12): string {
  return jwt.sign({ role, userId }, process.env.JWT_SECRET || "default_secret");
}

async function request(
  path: string,
  options: { method?: string; role?: string; userId?: number; body?: unknown } = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.role) headers.Cookie = `token=${token(options.role, options.userId)}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  return fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
}

before(async () => {
  app.use(express.json());
  app.use(cookieParser());
  app.use("/main-test", mainTestRoutes);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

beforeEach(() => {
  serviceCalls = [];
  serviceMock.evaluate = async (...args: unknown[]) => {
    serviceCalls.push({ method: "evaluate", args });
    return evaluation;
  };
  serviceMock.retry = async (...args: unknown[]) => {
    serviceCalls.push({ method: "retry", args });
    return evaluation;
  };
  serviceMock.getEvaluation = async (...args: unknown[]) => {
    serviceCalls.push({ method: "getEvaluation", args });
    return evaluation;
  };
  serviceMock.submitJuryEvaluation = async (...args: unknown[]) => {
    serviceCalls.push({ method: "submitJuryEvaluation", args });
    return { ...evaluation, juryStatus: "EVALUATED" };
  };
});

afterEach(() => {
  serviceMock.evaluate = originalMethods.evaluate;
  serviceMock.retry = originalMethods.retry;
  serviceMock.getEvaluation = originalMethods.getEvaluation;
  serviceMock.submitJuryEvaluation = originalMethods.submitJuryEvaluation;
});

test("POST evaluate authenticates a candidate and returns the evaluation contract", async () => {
  const response = await request("/main-test/sessions/41/evaluate", {
    method: "POST",
    role: "CANDIDAT",
  });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(body).sort(), [
    "criterionScores", "dimensionScores", "evaluatedAt", "evaluationStatus", "globalScore", "improvements",
    "juryComment", "juryScore", "juryStatus", "questionResults", "sessionId", "strengths",
  ]);
  assert.equal(body.sessionId, 41);
  assert.equal(serviceCalls[0].method, "evaluate");
  assert.deepEqual(serviceCalls[0].args, [41, 12]);
});

test("GET evaluation allows a candidate result lookup and forwards authenticated ownership", async () => {
  const response = await request("/main-test/sessions/41/evaluation", { role: "CANDIDAT", userId: 19 });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.globalScore, 86);
  assert.deepEqual(serviceCalls[0].args, [41, 19, "CANDIDAT"]);
});

test("POST evaluation retry is restricted to candidates and calls the retry workflow", async () => {
  const denied = await request("/main-test/sessions/41/evaluation/retry", {
    method: "POST",
    role: "JURY",
  });
  assert.equal(denied.status, 403);

  const allowed = await request("/main-test/sessions/41/evaluation/retry", {
    method: "POST",
    role: "CANDIDAT",
  });
  assert.equal(allowed.status, 200);
  assert.equal(serviceCalls[0].method, "retry");
});

test("POST jury evaluation rejects candidate access and accepts a validated jury request", async () => {
  const denied = await request("/main-test/sessions/41/evaluation/jury", {
    method: "POST",
    role: "CANDIDAT",
    body: { action: "VALIDATE" },
  });
  assert.equal(denied.status, 403);

  const allowed = await request("/main-test/sessions/41/evaluation/jury", {
    method: "POST",
    role: "JURY",
    body: { action: "EVALUATE", score: 91, comment: "Reviewed by the panel." },
  });
  const body = await allowed.json();

  assert.equal(allowed.status, 200);
  assert.equal(body.juryStatus, "EVALUATED");
  assert.equal(serviceCalls[0].method, "submitJuryEvaluation");
  assert.deepEqual(serviceCalls[0].args, [41, 12, "JURY", {
    action: "EVALUATE",
    score: 91,
    comment: "Reviewed by the panel.",
  }]);
});

test("rejects malformed IDs, jury bodies, and unauthenticated requests", async () => {
  const invalidId = await request("/main-test/sessions/not-an-id/evaluation", { role: "JURY" });
  assert.equal(invalidId.status, 400);

  const invalidBody = await request("/main-test/sessions/41/evaluation/jury", {
    method: "POST",
    role: "JURY",
    body: { action: "EVALUATE", score: 101 },
  });
  assert.equal(invalidBody.status, 400);

  const unauthenticated = await request("/main-test/sessions/41/evaluation");
  assert.equal(unauthenticated.status, 401);
  assert.equal(serviceCalls.length, 0);
});