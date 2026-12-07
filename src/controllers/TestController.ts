import { Request, Response } from "express";
import { TestService } from "../services/Test/TestService";
import { UserService } from "../services/userService";
import { Language } from "../enums/Language";
import { TestCategory } from "../enums/TestCategory";
import { HttpError } from "../utils/HttpError";
import { candidateAnswerMediaService } from "../services/Test/CandidateAnswerMediaService";

const service = new TestService();

/** HttpError keeps its status; any other error keeps the previous behaviour (400). */
const sendError = (res: Response, err: any, fallbackStatus = 400) =>
  res.status(err instanceof HttpError ? err.status : fallbackStatus).json({ error: err?.message ?? "Unexpected error" });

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
      sendError(res, err);
    }
  }

  async getCandidateProfile(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      return res.json(await service.getCandidateProfile(userId));
    } catch (err: any) {
      return res.status(500).json({ error: err.message ?? "Failed to fetch candidate profile" });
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

  // GET /AdmiSmart/test_CECRL/sessions/:sessionId/questions
  async getCecrlSessionQuestions(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      return res.json(await service.getCecrlSessionQuestions(Number(req.params.sessionId), userId));
    } catch (err: any) {
      return sendError(res, err, 500);
    }
  }

  // GET /AdmiSmart/main-test/sessions/:sessionId/questions
  async getMainTestSessionQuestions(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    try {
      return res.json(await service.getMainTestSessionQuestions(Number(req.params.sessionId), userId));
    } catch (err: any) {
      return sendError(res, err, 500);
    }
  }

  async getSessionStatus(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      const session = await service.getSessionStatus(Number(req.params.sessionId), userId);
      return res.json(session);
    } catch (err: any) {
      return sendError(res, err, 500);
    }
  }

  async saveSessionProgress(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      const result = await service.saveSessionProgress(
        Number(req.params.sessionId),
        userId,
        Array.isArray(req.body.answers) ? req.body.answers : [],
      );
      return res.json(result);
    } catch (err: any) {
      return sendError(res, err, 400);
    }
  }

  async abandonSession(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      const result = await service.abandonSession(
        Number(req.params.sessionId),
        userId,
        Array.isArray(req.body.answers) ? req.body.answers : [],
      );
      return res.json(result);
    } catch (err: any) {
      return sendError(res, err, 400);
    }
  }

  async completeMainTestSession(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      return res.json(await service.completeMainTestSession(Number(req.params.sessionId), userId));
    } catch (error: unknown) {
      return sendError(res, error, 400);
    }
  }

  async retryMainTestSessionQuestionTranscription(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      return res.json(await candidateAnswerMediaService.retryTranscription(
        Number(req.params.sessionId),
        Number(req.params.sessionQuestionId),
        userId,
      ));
    } catch (error: unknown) {
      if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
      }
      return res.status(500).json({ error: "Unable to retry transcription" });
    }
  }

  async uploadMainTestSessionQuestionMedia(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      const result = await candidateAnswerMediaService.upload(
        Number(req.params.sessionId),
        Number(req.params.sessionQuestionId),
        userId,
        req.file,
        {
          mediaType: req.body?.mediaType,
          mediaDuration: req.body?.mediaDuration,
        },
      );
      return res.status(201).json(result);
    } catch (error: unknown) {
      if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
      }

      console.error("Candidate media upload failed:", error);
      return res.status(500).json({ error: "Unable to store the media recording" });
    }
  }

  async getMainTestSessionQuestionMedia(req: Request, res: Response) {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      const media = await candidateAnswerMediaService.getForCandidate(
        Number(req.params.sessionId),
        Number(req.params.sessionQuestionId),
        userId,
      );

      res.setHeader("Content-Type", media.mimeType);
      res.setHeader("Content-Disposition", "inline; filename=recording");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");

      return res.sendFile(media.filePath, (error) => {
        if (!error) return;
        if (res.headersSent) {
          res.destroy(error);
          return;
        }
        console.error("Candidate media playback failed:", error);
        res.status(500).json({ error: "Unable to play the media recording" });
      });
    } catch (error: unknown) {
      if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
      }

      console.error("Candidate media retrieval failed:", error);
      return res.status(500).json({ error: "Unable to retrieve the media recording" });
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