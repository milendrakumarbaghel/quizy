const express = require("express");
const {
    listQuizzes,
    createQuiz,
    deleteQuiz,
    addQuestionToQuiz,
    getQuizQuestions,
    gradeQuiz,
} = require("../services/quizService");

const router = express.Router();

router.get("/", async (_req, res, next) => {
    try {
        const quizzes = await listQuizzes();
        res.json(quizzes);
    } catch (error) {
        next(error);
    }
});

router.post("/", async (req, res, next) => {
    try {
        const quiz = await createQuiz(req.body ?? {});
        res.status(201).json(quiz);
    } catch (error) {
        next(error);
    }
});

router.delete("/:quizId", async (req, res, next) => {
    try {
        const { quizId } = req.params;
        const result = await deleteQuiz(quizId);
        res.status(200).json({
            success: true,
            message: "Quiz deleted",
            data: result,
        });
    } catch (error) {
        next(error);
    }
});

router.post("/:quizId/questions", async (req, res, next) => {
    try {
        const { quizId } = req.params;
        const question = await addQuestionToQuiz(quizId, req.body ?? {});
        res.status(201).json(question);
    } catch (error) {
        next(error);
    }
});

router.get("/:quizId/questions", async (req, res, next) => {
    try {
        const { quizId } = req.params;
        const result = await getQuizQuestions(quizId);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

router.post("/:quizId/submit", async (req, res, next) => {
    try {
        const { quizId } = req.params;
        const { answers } = req.body ?? {};
        const result = await gradeQuiz(quizId, answers);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
