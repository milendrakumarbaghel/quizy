const { validateQuestionPayload, QUESTION_TYPES } = require("../src/services/quizService");
const AppError = require("../src/utils/AppError");

describe("validateQuestionPayload", () => {
    it("accepts a valid single choice question", () => {
        const payload = {
            text: "What is 2 + 2?",
            type: QUESTION_TYPES.SINGLE_CHOICE,
            options: [
                { text: "3" },
                { text: "4", isCorrect: true },
            ],
        };

        const result = validateQuestionPayload(payload);

        expect(result).toMatchObject({
            text: "What is 2 + 2?",
            type: QUESTION_TYPES.SINGLE_CHOICE,
        });
        expect(result.options).toHaveLength(2);
    });

    it("rejects single choice questions without exactly one correct option", () => {
        const payload = {
            text: "Pick the correct one",
            type: QUESTION_TYPES.SINGLE_CHOICE,
            options: [
                { text: "Option A" },
                { text: "Option B" },
            ],
        };

        expect(() => validateQuestionPayload(payload)).toThrow(AppError);
    });

    it("requires multiple choice questions to have at least one correct option", () => {
        const payload = {
            text: "Select the vowels",
            type: QUESTION_TYPES.MULTIPLE_CHOICE,
            options: [
                { text: "B" },
                { text: "C" },
                { text: "D" },
            ],
        };

        expect(() => validateQuestionPayload(payload)).toThrow(AppError);
    });

    it("enforces a text answer when creating text questions", () => {
        const payload = {
            text: "Name the process",
            type: QUESTION_TYPES.TEXT,
        };

        expect(() => validateQuestionPayload(payload)).toThrow(AppError);
    });

    it("caps text answers at 300 characters", () => {
        const payload = {
            text: "Provide a description",
            type: QUESTION_TYPES.TEXT,
            correctTextAnswer: "a".repeat(301),
        };

        expect(() => validateQuestionPayload(payload)).toThrow(AppError);
    });
});
