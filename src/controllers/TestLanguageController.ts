import { Request, Response } from "express";
import { TestLanguageService } from "../services/languageTest/TestLanguageService";
import { UserService } from "../services/userService";
import { Language } from "../enums/Language";

const service = new TestLanguageService();

export class TestLanguageController {

  // Start a new test session
  async startTest(req: Request, res: Response) {
  const  TokenPayload = req.user as any;
  if (!TokenPayload) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const user = await UserService.getUserByID(TokenPayload.userId);
if (!user) {
    return res.status(401).json({ error: "user not found" });
  }
  const language: Language = req.body.language as Language;
  if (!language) {
    return res.status(400).json({ error: "Language is required" });
  }
    try {
      const session = await service.startTest(user.userId, language);
      res.json(session);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  // Get all questions for a session
  async getQuestions(req: Request, res: Response) {
    const { sessionId } = req.params;

    try {
      const questions = await service.getQuestions(Number(sessionId));
      res.json(questions);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  // ✅ Submit all answers at once
  async submit(req: Request, res: Response) {
    const { sessionId, answers } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: "No answers provided" });
    }

    try {
      const result = await service.submitTest(Number(sessionId), answers);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }
}