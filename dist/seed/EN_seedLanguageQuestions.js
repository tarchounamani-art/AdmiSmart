"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Question_1 = require("../entity/Question");
const QuestionOption_1 = require("../entity/QuestionOption");
const Level_1 = require("../enums/Level");
const QuestionType_1 = require("../enums/QuestionType");
const TestCategory_1 = require("../enums/TestCategory");
const Language_1 = require("../enums/Language");
const data = [
    // ---------- A1 (10) ----------
    {
        text: "What is your name?",
        level: Level_1.Level.A1,
        options: ["I am John", "Yes", "Blue", "Run"],
        correct: 0,
    },
    {
        text: "She ___ a student.",
        level: Level_1.Level.A1,
        options: ["is", "are", "am", "be"],
        correct: 0,
    },
    {
        text: "I ___ coffee.",
        level: Level_1.Level.A1,
        options: ["drink", "drinks", "drank", "drinking"],
        correct: 0,
    },
    {
        text: "Which is a color?",
        level: Level_1.Level.A1,
        options: ["Apple", "Blue", "Car", "Run"],
        correct: 1,
    },
    {
        text: "They ___ happy.",
        level: Level_1.Level.A1,
        options: ["is", "are", "be", "am"],
        correct: 1,
    },
    {
        text: "He ___ football.",
        level: Level_1.Level.A1,
        options: ["play", "plays", "playing", "played"],
        correct: 1,
    },
    {
        text: "We ___ students.",
        level: Level_1.Level.A1,
        options: ["is", "are", "be", "am"],
        correct: 1,
    },
    {
        text: "This ___ a book.",
        level: Level_1.Level.A1,
        options: ["is", "are", "be", "am"],
        correct: 0,
    },
    {
        text: "I ___ 20 years old.",
        level: Level_1.Level.A1,
        options: ["am", "is", "are", "be"],
        correct: 0,
    },
    {
        text: "Choose the correct word: cat is a ___",
        level: Level_1.Level.A1,
        options: ["animal", "car", "city", "color"],
        correct: 0,
    },
    // ---------- A2 (10) ----------
    {
        text: "She ___ to school every day.",
        level: Level_1.Level.A2,
        options: ["go", "goes", "going", "gone"],
        correct: 1,
    },
    {
        text: "Past of 'go'?",
        level: Level_1.Level.A2,
        options: ["goed", "went", "goes", "gone"],
        correct: 1,
    },
    {
        text: "He ___ not like pizza.",
        level: Level_1.Level.A2,
        options: ["do", "does", "did", "doing"],
        correct: 1,
    },
    {
        text: "I ___ TV yesterday.",
        level: Level_1.Level.A2,
        options: ["watch", "watched", "watching", "watches"],
        correct: 1,
    },
    {
        text: "They ___ playing now.",
        level: Level_1.Level.A2,
        options: ["is", "are", "be", "am"],
        correct: 1,
    },
    {
        text: "We ___ dinner at 8.",
        level: Level_1.Level.A2,
        options: ["have", "has", "having", "had"],
        correct: 0,
    },
    {
        text: "Choose correct: She ___ tired.",
        level: Level_1.Level.A2,
        options: ["is", "are", "am", "be"],
        correct: 0,
    },
    {
        text: "He ___ a car.",
        level: Level_1.Level.A2,
        options: ["have", "has", "having", "had"],
        correct: 1,
    },
    {
        text: "They ___ to Paris last year.",
        level: Level_1.Level.A2,
        options: ["go", "went", "gone", "going"],
        correct: 1,
    },
    {
        text: "We ___ happy yesterday.",
        level: Level_1.Level.A2,
        options: ["was", "were", "is", "are"],
        correct: 1,
    },
    // ---------- B1 (10) ----------
    {
        text: "If I ___ time, I will travel.",
        level: Level_1.Level.B1,
        options: ["have", "had", "having", "has"],
        correct: 0,
    },
    {
        text: "I have ___ to London.",
        level: Level_1.Level.B1,
        options: ["be", "been", "being", "was"],
        correct: 1,
    },
    {
        text: "Choose correct: She ___ working here for 2 years.",
        level: Level_1.Level.B1,
        options: ["is", "has been", "was", "be"],
        correct: 1,
    },
    {
        text: "He ___ already finished.",
        level: Level_1.Level.B1,
        options: ["have", "has", "had", "having"],
        correct: 1,
    },
    {
        text: "They ___ when I arrived.",
        level: Level_1.Level.B1,
        options: ["left", "have left", "had left", "leaving"],
        correct: 2,
    },
    {
        text: "I enjoy ___ books.",
        level: Level_1.Level.B1,
        options: ["read", "reading", "reads", "readed"],
        correct: 1,
    },
    {
        text: "She is interested ___ music.",
        level: Level_1.Level.B1,
        options: ["in", "on", "at", "to"],
        correct: 0,
    },
    {
        text: "He ___ speak French.",
        level: Level_1.Level.B1,
        options: ["can", "must", "should", "may"],
        correct: 0,
    },
    {
        text: "Choose correct sentence:",
        level: Level_1.Level.B1,
        options: [
            "I have been to Paris",
            "I has been to Paris",
            "I am been to Paris",
            "I be to Paris",
        ],
        correct: 0,
    },
    {
        text: "We ___ meet tomorrow.",
        level: Level_1.Level.B1,
        options: ["will", "did", "was", "have"],
        correct: 0,
    },
    // ---------- B2 (10) ----------
    {
        text: "He suggested ___ earlier.",
        level: Level_1.Level.B2,
        options: ["to leave", "leaving", "leave", "left"],
        correct: 1,
    },
    {
        text: "The book ___ by her.",
        level: Level_1.Level.B2,
        options: ["was written", "wrote", "is write", "writing"],
        correct: 0,
    },
    {
        text: "If I ___ you, I would go.",
        level: Level_1.Level.B2,
        options: ["am", "were", "was", "be"],
        correct: 1,
    },
    {
        text: "She ___ him since 2010.",
        level: Level_1.Level.B2,
        options: ["knows", "knew", "has known", "knowing"],
        correct: 2,
    },
    {
        text: "I regret ___ that.",
        level: Level_1.Level.B2,
        options: ["say", "saying", "to say", "said"],
        correct: 1,
    },
    {
        text: "He denied ___ it.",
        level: Level_1.Level.B2,
        options: ["do", "doing", "did", "done"],
        correct: 1,
    },
    {
        text: "They managed ___ the problem.",
        level: Level_1.Level.B2,
        options: ["solve", "to solve", "solving", "solved"],
        correct: 1,
    },
    {
        text: "I look forward to ___ you.",
        level: Level_1.Level.B2,
        options: ["see", "seeing", "saw", "seen"],
        correct: 1,
    },
    {
        text: "She avoided ___ him.",
        level: Level_1.Level.B2,
        options: ["meet", "meeting", "met", "to meet"],
        correct: 1,
    },
    {
        text: "He insisted ___ paying.",
        level: Level_1.Level.B2,
        options: ["on", "in", "at", "to"],
        correct: 0,
    },
    // ---------- C1 (10) ----------
    {
        text: "Had I known, I ___ differently.",
        level: Level_1.Level.C1,
        options: ["would act", "would have acted", "act", "acted"],
        correct: 1,
    },
    {
        text: "Choose synonym of 'significant'",
        level: Level_1.Level.C1,
        options: ["small", "important", "weak", "late"],
        correct: 1,
    },
    {
        text: "He ___ to have completed it.",
        level: Level_1.Level.C1,
        options: ["claims", "claim", "claimed", "claiming"],
        correct: 0,
    },
    {
        text: "It is vital that he ___ present.",
        level: Level_1.Level.C1,
        options: ["is", "be", "was", "being"],
        correct: 1,
    },
    {
        text: "She speaks as if she ___ everything.",
        level: Level_1.Level.C1,
        options: ["knows", "knew", "know", "known"],
        correct: 1,
    },
    {
        text: "Hardly ___ when it started raining.",
        level: Level_1.Level.C1,
        options: ["I arrived", "had I arrived", "I had arrived", "arrived I"],
        correct: 1,
    },
    {
        text: "He objected ___ the proposal.",
        level: Level_1.Level.C1,
        options: ["to", "at", "on", "in"],
        correct: 0,
    },
    {
        text: "She is capable ___ doing it.",
        level: Level_1.Level.C1,
        options: ["of", "to", "in", "at"],
        correct: 0,
    },
    {
        text: "He tends ___ late.",
        level: Level_1.Level.C1,
        options: ["arrive", "to arrive", "arriving", "arrived"],
        correct: 1,
    },
    {
        text: "I would rather you ___ now.",
        level: Level_1.Level.C1,
        options: ["leave", "left", "leaving", "to leave"],
        correct: 1,
    },
    // ---------- C2 (10) ----------
    {
        text: "No sooner ___ than he left.",
        level: Level_1.Level.C2,
        options: [
            "had he arrived",
            "he arrived",
            "did he arrive",
            "he had arrived",
        ],
        correct: 0,
    },
    {
        text: "Meaning of 'ubiquitous'?",
        level: Level_1.Level.C2,
        options: ["rare", "everywhere", "hidden", "unknown"],
        correct: 1,
    },
    {
        text: "Choose correct inversion:",
        level: Level_1.Level.C2,
        options: [
            "Rarely have I seen such beauty",
            "Rarely I have seen such beauty",
            "Rarely seen I such beauty",
            "Rarely I seen such beauty",
        ],
        correct: 0,
    },
    {
        text: "He was accused ___ fraud.",
        level: Level_1.Level.C2,
        options: ["of", "for", "with", "on"],
        correct: 0,
    },
    {
        text: "She prides herself ___ her work.",
        level: Level_1.Level.C2,
        options: ["on", "in", "at", "for"],
        correct: 0,
    },
    {
        text: "He refrained ___ speaking.",
        level: Level_1.Level.C2,
        options: ["from", "to", "of", "in"],
        correct: 0,
    },
    {
        text: "Little ___ about the incident.",
        level: Level_1.Level.C2,
        options: ["did he know", "he knew", "knew he", "he did know"],
        correct: 0,
    },
    {
        text: "Not only ___ late, but he also forgot.",
        level: Level_1.Level.C2,
        options: ["was he", "he was", "did he", "he did"],
        correct: 0,
    },
    {
        text: "Scarcely ___ when the phone rang.",
        level: Level_1.Level.C2,
        options: ["had I slept", "I slept", "I had slept", "slept I"],
        correct: 0,
    },
    {
        text: "He has an ___ knowledge of the subject.",
        level: Level_1.Level.C2,
        options: ["extensive", "big", "large", "wide"],
        correct: 0,
    },
];
async function seed() {
    await data_source_1.AppDataSource.initialize();
    const repo = data_source_1.AppDataSource.getRepository(Question_1.Question);
    const existingQuestions = await repo.find({
        where: {
            language: Language_1.Language.EN,
            questionType: QuestionType_1.QuestionType.QCM,
            questionCategory: TestCategory_1.TestCategory.CECRL,
        },
        select: ["text", "languageLevel"],
    });
    const questionKey = (level, text) => `${level}:${text}`;
    const existingKeys = new Set(existingQuestions.map((question) => questionKey(question.languageLevel, question.text)));
    let insertedCount = 0;
    for (const q of data) {
        const key = questionKey(q.level, q.text);
        if (existingKeys.has(key))
            continue;
        const question = new Question_1.Question();
        question.text = q.text;
        question.language = Language_1.Language.EN;
        question.languageLevel = q.level;
        question.questionType = QuestionType_1.QuestionType.QCM;
        question.questionCategory = TestCategory_1.TestCategory.CECRL;
        question.options = q.options.map((opt, index) => {
            const option = new QuestionOption_1.QuestionOption();
            option.text = opt;
            option.isCorrect = index === q.correct;
            return option;
        });
        await repo.save(question);
        existingKeys.add(key);
        insertedCount++;
    }
    console.log(`${insertedCount} EN questions inserted; ${data.length - insertedCount} already existed.`);
    process.exit();
}
seed();
