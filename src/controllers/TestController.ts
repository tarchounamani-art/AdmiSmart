import { Request, Response } from "express";
import { TestService } from "../services/Test/TestService";
import { UserService } from "../services/userService";
import { Language } from "../enums/Language";
import { TestCategory } from "../enums/TestCategory";

const service = new TestService();

export class TestController {

  // Start a new test session
  async startTest(req: Request, res: Response) {
    const TokenPayload = req.user as any;

    if (!TokenPayload) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const user = await UserService.getUserByID(TokenPayload.userId);
    if (!user) {
      return res.status(401).json({ error: "user not found" });
    }
    const language: Language = req.body.language as Language;
    const testCategory = req.body.testCategory as TestCategory;
    const programId = req.body.programId ? Number(req.body.programId) : undefined;

    if (!language) {
      return res.status(400).json({ error: "Language is required" });
    }
    try {
      const session = await service.startTest(user.userId, language, testCategory, programId ? Number(programId) : undefined);
      res.json(session);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  async getTestsByCandidat(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const sessions = await service.getTestsByCandidat(userId);
      return res.json(sessions);
    } catch (err: any) {
      return res.status(500).json({ error: err.message ?? "Failed to fetch candidate sessions" });
    }
  }

  // Get all questions for a session
  async getQuestions(req: Request, res: Response) {
    const { sessionId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      const questions = await service.getQuestions(Number(sessionId), userId);
      return res.json(questions);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  // ✅ Submit all answers at once
  async submit(req: Request, res: Response) {
    const { sessionId, answers } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!Number.isInteger(Number(sessionId)) || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: "A valid session and answers are required" });
    }

    try {
      const result = await service.submitTest(Number(sessionId), answers, userId);
      return res.json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }
}