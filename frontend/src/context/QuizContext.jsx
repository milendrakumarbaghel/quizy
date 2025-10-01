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

export const QUESTION_TYPES = {
    SINGLE_CHOICE: "SINGLE_CHOICE",
    MULTIPLE_CHOICE: "MULTIPLE_CHOICE",
    TEXT: "TEXT",
};

const emptyAnswer = { optionIds: [], textAnswer: "" };

const mergeAnswer = (previous = emptyAnswer, next = emptyAnswer) => ({
    optionIds: Array.isArray(next.optionIds) ? next.optionIds : previous.optionIds,
    textAnswer:
        typeof next.textAnswer === "string"
            ? next.textAnswer
            : typeof previous.textAnswer === "string"
                ? previous.textAnswer
                : "",
});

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

    const [quizzes, setQuizzes] = useState([]);
    const [quizzesStatus, setQuizzesStatus] = useState("idle");
    const [activeQuizId, setActiveQuizId] = useState(DEFAULT_QUIZ_ID || null);

    const hasStarted = Boolean(quiz);

    const updateAnswer = useCallback((questionId, nextValue) => {
        if (!questionId) {
            return;
        }

        setAnswers((prev) => {
            const previous = prev[questionId] ?? emptyAnswer;
            const next = typeof nextValue === "function" ? nextValue(previous) : nextValue;
            return {
                ...prev,
                [questionId]: mergeAnswer(previous, next),
            };
        });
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

    const fetchQuizDetails = useCallback(async (quizId) => {
        const response = await fetch(`${API_BASE_URL}/quizzes/${quizId}/questions`);

        if (!response.ok) {
            throw new Error("Failed to load quiz questions");
        }

        return response.json();
    }, []);

    const startQuiz = useCallback(
        async (quizIdParam = null) => {
            const quizId = quizIdParam ?? activeQuizId ?? DEFAULT_QUIZ_ID;

            if (!quizId) {
                throw new Error("No quiz selected");
            }

            setStatus("loading");
            setAutoSubmitted(false);

            try {
                const data = await fetchQuizDetails(quizId);

                setQuiz(data);
                setAnswers({});
                setCurrentQuestionIndex(0);
                setResult(null);
                setActiveQuizId(quizId);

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
        },
        [activeQuizId, fetchQuizDetails]
    );

    const loadQuizzes = useCallback(async () => {
        setQuizzesStatus("loading");

        try {
            const response = await fetch(`${API_BASE_URL}/quizzes`);

            if (!response.ok) {
                throw new Error("Failed to load quizzes");
            }

            const data = await response.json();
            setQuizzes(data);

            if (data.length > 0) {
                const hasActive = activeQuizId && data.some((quizItem) => quizItem.id === activeQuizId);
                if (!hasActive) {
                    setActiveQuizId(data[0].id);
                }
            } else {
                setActiveQuizId(null);
            }

            setQuizzesStatus("success");
            return data;
        } catch (error) {
            console.error(error);
            setQuizzesStatus("error");
            throw error;
        }
    }, [activeQuizId]);

    const createQuiz = useCallback(
        async ({ title, description }) => {
            const response = await fetch(`${API_BASE_URL}/quizzes`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, description }),
            });

            if (!response.ok) {
                const error = await response.json().catch(() => ({}));
                throw new Error(error.message || "Unable to create quiz");
            }

            const data = await response.json();
            setQuizzes((prev) => [data, ...prev]);
            setActiveQuizId(data.id);
            return data;
        },
        []
    );

    const deleteQuiz = useCallback(async (quizId) => {
        if (!quizId) {
            throw new Error("Quiz id is required");
        }

        const response = await fetch(`${API_BASE_URL}/quizzes/${quizId}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || "Unable to delete quiz");
        }

        setQuizzes((prev) => {
            const next = prev.filter((quizItem) => quizItem.id !== quizId);

            setActiveQuizId((prevActive) => {
                if (prevActive !== quizId) {
                    return prevActive;
                }

                return next.length > 0 ? next[0].id : null;
            });

            return next;
        });

        return response.json().catch(() => ({ success: true }));
    }, []);

    const addQuestionToQuiz = useCallback(async (quizId, payload) => {
        const response = await fetch(`${API_BASE_URL}/quizzes/${quizId}/questions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || "Unable to add question");
        }

        return response.json();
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
                    answers: quiz.questions.map((question) => {
                        const entry = answers[question.id] ?? emptyAnswer;

                        if (question.type === QUESTION_TYPES.TEXT) {
                            return { questionId: question.id, textAnswer: entry.textAnswer };
                        }

                        return { questionId: question.id, optionIds: entry.optionIds };
                    }),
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

    const goToQuestion = useCallback(
        (index) => {
            setCurrentQuestionIndex(() => {
                if (!quiz) {
                    return 0;
                }

                return Math.min(Math.max(index, 0), quiz.questions.length - 1);
            });
        },
        [quiz]
    );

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
            result,
            answers,
            hasStarted,
            currentQuestionIndex,
            startQuiz,
            submitQuiz,
            resetQuiz,
            nextQuestion,
            previousQuestion,
            goToQuestion,
            updateAnswer,
            timerSeconds,
            timerDuration,
            isTimerActive: timerActive,
            autoSubmitted,
            quizzes,
            quizzesStatus,
            loadQuizzes,
            createQuiz,
            deleteQuiz,
            addQuestionToQuiz,
            fetchQuizDetails,
            activeQuizId,
            setActiveQuizId,
            QUESTION_TYPES,
        }),
        [
            status,
            quiz,
            result,
            answers,
            hasStarted,
            currentQuestionIndex,
            startQuiz,
            submitQuiz,
            resetQuiz,
            nextQuestion,
            previousQuestion,
            goToQuestion,
            updateAnswer,
            timerSeconds,
            timerDuration,
            timerActive,
            autoSubmitted,
            quizzes,
            quizzesStatus,
            loadQuizzes,
            createQuiz,
            deleteQuiz,
            addQuestionToQuiz,
            fetchQuizDetails,
            activeQuizId,
            setActiveQuizId,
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
