import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { useNavigate } from "react-router-dom";

const QuizContext = createContext(undefined);

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";
const DEFAULT_QUIZ_ID = import.meta.env.VITE_QUIZ_ID ?? "general-knowledge";
const SECONDS_PER_QUESTION = Number(import.meta.env.VITE_SECONDS_PER_QUESTION ?? 30);

export const QuizProvider = ({ children }) => {
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [status, setStatus] = useState("idle");
    const [answers, setAnswers] = useState({});
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [result, setResult] = useState(null);
    const [timerDuration, setTimerDuration] = useState(null);
    const [timerSeconds, setTimerSeconds] = useState(null);
    const [timerActive, setTimerActive] = useState(false);
    const [autoSubmitted, setAutoSubmitted] = useState(false);

    const hasStarted = Boolean(quiz);

    const selectAnswer = useCallback((questionId, optionId) => {
        setAnswers((prev) => ({
            ...prev,
            [questionId]: optionId,
        }));
    }, []);

    const resetQuiz = useCallback(() => {
        setQuiz(null);
        setStatus("idle");
        setAnswers({});
        setCurrentQuestionIndex(0);
        setResult(null);
        setTimerDuration(null);
        setTimerSeconds(null);
        setTimerActive(false);
        setAutoSubmitted(false);
    }, []);

    const startQuiz = useCallback(async () => {
        setStatus("loading");
        setAutoSubmitted(false);

        try {
            const response = await fetch(`${API_BASE_URL}/quizzes/${DEFAULT_QUIZ_ID}/questions`);

            if (!response.ok) {
                throw new Error("Failed to load quiz questions");
            }

            const data = await response.json();

            setQuiz(data);
            setAnswers({});
            setCurrentQuestionIndex(0);
            setResult(null);

            const duration = Number.isFinite(SECONDS_PER_QUESTION)
                ? data.questions.length * SECONDS_PER_QUESTION
                : data.questions.length * 30;

            setTimerDuration(duration);
            setTimerSeconds(duration);
            setTimerActive(true);
            setStatus("ready");

            return { success: true, quiz: data };
        } catch (error) {
            console.error(error);
            setStatus("error");
            throw error;
        }
    }, []);

    const submitQuiz = useCallback(
        async ({ autoSubmit = false } = {}) => {
            if (!quiz) {
                throw new Error("Quiz is not loaded");
            }

            setTimerActive(false);
            setStatus(autoSubmit ? "auto-submitting" : "submitting");

            try {
                const payload = {
                    answers: quiz.questions.map((question) => ({
                        questionId: question.id,
                        optionId: answers[question.id] ?? null,
                    })),
                };

                const response = await fetch(`${API_BASE_URL}/quizzes/${quiz.id}/submit`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });

                if (!response.ok) {
                    throw new Error("Quiz submission failed");
                }

                const data = await response.json();
                setResult(data);
                setStatus("completed");

                if (autoSubmit) {
                    setAutoSubmitted(true);
                }

                return data;
            } catch (error) {
                console.error(error);
                setStatus("error");
                throw error;
            }
        },
        [answers, quiz]
    );

    const nextQuestion = useCallback(() => {
        setCurrentQuestionIndex((index) => {
            if (!quiz) {
                return index;
            }

            return Math.min(index + 1, quiz.questions.length - 1);
        });
    }, [quiz]);

    const previousQuestion = useCallback(() => {
        setCurrentQuestionIndex((index) => Math.max(index - 1, 0));
    }, []);

    const goToQuestion = useCallback((index) => {
        setCurrentQuestionIndex(() => {
            if (!quiz) {
                return 0;
            }

            return Math.min(Math.max(index, 0), quiz.questions.length - 1);
        });
    }, [quiz]);

    useEffect(() => {
        if (!timerActive || timerSeconds === null) {
            return undefined;
        }

        const intervalId = setInterval(() => {
            setTimerSeconds((seconds) => {
                if (seconds === null) {
                    return seconds;
                }

                if (seconds <= 1) {
                    clearInterval(intervalId);
                    setTimerActive(false);
                    setAutoSubmitted(true);
                    return 0;
                }

                return seconds - 1;
            });
        }, 1000);

        return () => clearInterval(intervalId);
    }, [timerActive]);

    useEffect(() => {
        if (autoSubmitted && quiz && !result) {
            submitQuiz({ autoSubmit: true })
                .then(() => {
                    navigate("/results", { replace: true });
                })
                .catch((error) => {
                    console.error(error);
                });
        }
    }, [autoSubmitted, navigate, quiz, result, submitQuiz]);

    const value = useMemo(
        () => ({
            status,
            quiz,
            answers,
            result,
            hasStarted,
            currentQuestionIndex,
            selectAnswer,
            startQuiz,
            submitQuiz,
            resetQuiz,
            nextQuestion,
            previousQuestion,
            goToQuestion,
            timerSeconds,
            timerDuration,
            isTimerActive: timerActive,
            autoSubmitted,
        }),
        [
            status,
            quiz,
            answers,
            result,
            hasStarted,
            currentQuestionIndex,
            selectAnswer,
            startQuiz,
            submitQuiz,
            resetQuiz,
            nextQuestion,
            previousQuestion,
            goToQuestion,
            timerSeconds,
            timerDuration,
            timerActive,
            autoSubmitted,
        ]
    );

    return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
};

export const useQuiz = () => {
    const context = useContext(QuizContext);

    if (!context) {
        throw new Error("useQuiz must be used within a QuizProvider");
    }

    return context;
};
