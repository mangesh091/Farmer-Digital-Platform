

import React, { useState, useMemo, useEffect } from 'react';
import { ForumQuestion, ForumAnswer, User } from '../types';
import { generateAnswer } from '../services/geminiService';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { Spinner } from './common/Spinner';
import { useTranslation } from '../i18n';
import { useUser } from '../auth';
import Modal from './common/Modal';

// Mock user data
const user1: User = { name: 'Ramesh Patil', contact: 'ramesh@example.com' };
const user2: User = { name: 'Priya Sharma', contact: 'priya@example.com' };
const user3: User = { name: 'Suresh Jadhav', contact: 'suresh@example.com' };
const user4: User = { name: 'Anita Desai', contact: 'anita@example.com' };
const user5: User = { name: 'Vikram Singh', contact: 'vikram@example.com' };


// Mock data for the forum with Marathi translations
const initialQuestions: ForumQuestion[] = [
  {
    id: 1,
    user: user1,
    title: {
      en: 'Tomato plants are getting yellow leaves',
      mr: 'टोमॅटोच्या झाडांना पिवळी पाने येत आहेत',
    },
    description: {
      en: 'My tomato plants in the greenhouse have started showing yellow leaves from the bottom. I am using drip irrigation and standard fertilizers. What could be the cause and how can I fix it?',
      mr: 'माझ्या ग्रीनहाउसमधील टोमॅटोच्या झाडांना खालून पिवळी पाने दिसू लागली आहेत. मी ठिबक सिंचन आणि प्रमाणित खते वापरत आहे. याचे कारण काय असू शकते आणि मी ते कसे दुरुस्त करू शकेन?',
    },
    answers: [
      { id: 1, user: user3, text: { en: 'It could be a nitrogen deficiency. Try adding some compost or a balanced NPK fertilizer.', mr: 'ही नायट्रोजनची कमतरता असू शकते. थोडे कंपोस्ट किंवा संतुलित एनपीके खत घालून पहा.' }, votes: 15 },
      { id: 2, user: user4, text: { en: 'Also check for overwatering. Yellow leaves can be a sign of root rot if the soil is too wet.', mr: 'जास्त पाणी दिले जात नाही ना हेही तपासा. माती खूप ओली असल्यास पिवळी पाने मूळ कुजण्याचे लक्षण असू शकते.' }, votes: 8 },
    ],
  },
  {
    id: 2,
    user: user2,
    title: {
      en: 'Best way to control pests on cabbage organically?',
      mr: 'कोबीवरील कीड सेंद्रिय पद्धतीने नियंत्रित करण्याचा उत्तम मार्ग कोणता?',
    },
    description: {
      en: 'I want to avoid chemical pesticides on my cabbage farm. What are some effective and affordable organic pest control methods for common cabbage pests like aphids and cabbage worms?',
      mr: 'मला माझ्या कोबीच्या शेतात रासायनिक कीटकनाशके टाळायची आहेत. मावा आणि कोबीवरील अळ्या यांसारख्या सामान्य किडींसाठी काही प्रभावी आणि स्वस्त सेंद्रिय कीड नियंत्रण पद्धती कोणत्या आहेत?',
    },
    answers: [
      { id: 3, user: user5, text: { en: 'Neem oil spray is very effective. Mix it with some liquid soap and water and spray every week. Also, try planting marigold flowers around your cabbage patch; they repel many pests.', mr: 'कडुलिंबाच्या तेलाची फवारणी खूप प्रभावी आहे. ते थोड्या द्रवरूप साबणाने आणि पाण्याने मिसळा आणि दर आठवड्याला फवारणी करा. तसेच, तुमच्या कोबीच्या वाफ्याभोवती झेंडूची फुले लावण्याचा प्रयत्न करा; ते अनेक किडींना दूर ठेवतात.' }, votes: 22 },
    ],
  },
];

const Forum: React.FC = () => {
    const [questions, setQuestions] = useState<ForumQuestion[]>(initialQuestions);
    const [selectedQuestion, setSelectedQuestion] = useState<ForumQuestion | null>(questions[0] || null);
    const [aiAnswer, setAiAnswer] = useState<string>('');
    const [isLoadingAi, setIsLoadingAi] = useState<boolean>(false);
    const [isAskModalOpen, setAskModalOpen] = useState<boolean>(false);
    const [newQuestion, setNewQuestion] = useState({ title: '', description: '' });
    const [newAnswer, setNewAnswer] = useState('');
    const [errors, setErrors] = useState({ title: '', description: '' });
    const [sortBy, setSortBy] = useState<'newest' | 'mostVoted'>('newest');
    const [votedAnswers, setVotedAnswers] = useState<Set<number>>(new Set());
    const [searchTerm, setSearchTerm] = useState('');

    const { t, language } = useTranslation();
    const { user } = useUser();

    const filteredQuestions = useMemo(() => {
        if (!searchTerm) {
            return questions;
        }
        const lowercasedTerm = searchTerm.toLowerCase();
        return questions.filter(q =>
            (q.title[language] || q.title.en).toLowerCase().includes(lowercasedTerm) ||
            (q.description[language] || q.description.en).toLowerCase().includes(lowercasedTerm)
        );
    }, [questions, searchTerm, language]);
    
    // Deselect question if it gets filtered out
    useEffect(() => {
        if (selectedQuestion && !filteredQuestions.find(q => q.id === selectedQuestion.id)) {
            setSelectedQuestion(null);
        }
    }, [filteredQuestions, selectedQuestion]);
    
    const sortedAnswers = useMemo(() => {
        if (!selectedQuestion) return [];
        const answersCopy = [...selectedQuestion.answers];
        if (sortBy === 'mostVoted') {
            answersCopy.sort((a, b) => b.votes - a.votes);
        } else {
             answersCopy.sort((a, b) => b.id - a.id);
        }
        return answersCopy;
    }, [selectedQuestion, sortBy]);

    const handleSelectQuestion = (question: ForumQuestion) => {
        setSelectedQuestion(question);
        setAiAnswer('');
        setNewAnswer('');
        setSortBy('newest');
    };

    const handleAskAI = async () => {
        if (!selectedQuestion) return;

        setIsLoadingAi(true);
        setAiAnswer('');
        try {
            const answer = await generateAnswer(selectedQuestion.title[language], selectedQuestion.description[language], language);
            setAiAnswer(answer);
        } catch (error) {
            console.error("Failed to get AI answer:", error);
            setAiAnswer(t('forum.errorAI'));
        } finally {
            setIsLoadingAi(false);
        }
    };
    
    const validateNewQuestion = () => {
        const newErrors = { title: '', description: '' };
        let isValid = true;
        if (newQuestion.title.trim().length < 10) {
            newErrors.title = t('validation.questionTitleShort');
            isValid = false;
        }
        if (newQuestion.description.trim().length < 20) {
            newErrors.description = t('validation.questionDescShort');
            isValid = false;
        }
        setErrors(newErrors);
        return isValid;
    }

    const handleNewQuestionSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (user && validateNewQuestion()) {
            const newQ: ForumQuestion = {
                id: Date.now(),
                user: user,
                title: { en: newQuestion.title, mr: newQuestion.title },
                description: { en: newQuestion.description, mr: newQuestion.description },
                answers: [],
            };
            setQuestions([newQ, ...questions]);
            setSelectedQuestion(newQ);
            setAskModalOpen(false);
            setNewQuestion({ title: '', description: '' });
        }
    }

    const handleNewAnswerSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (user && newAnswer.trim() && selectedQuestion) {
            const newAns: ForumAnswer = {
                id: Date.now(),
                user,
                text: { en: newAnswer, mr: newAnswer },
                votes: 0,
            };
            const updatedQuestions = questions.map(q => 
                q.id === selectedQuestion.id 
                ? { ...q, answers: [...q.answers, newAns] } 
                : q
            );
            setQuestions(updatedQuestions);
            setSelectedQuestion(updatedQuestions.find(q => q.id === selectedQuestion.id)!);
            setNewAnswer('');
        }
    };
    
    const handleVote = (answerId: number) => {
        if (!user) {
            alert(t('forum.loginToVote'));
            return;
        }
        if (votedAnswers.has(answerId)) return; // Already voted in this session

        const updatedQuestions = questions.map(q => {
            if (q.id === selectedQuestion?.id) {
                const updatedAnswers = q.answers.map(ans => {
                    if (ans.id === answerId) {
                        return { ...ans, votes: ans.votes + 1 };
                    }
                    return ans;
                });
                return { ...q, answers: updatedAnswers };
            }
            return q;
        });

        setQuestions(updatedQuestions);
        setSelectedQuestion(updatedQuestions.find(q => q.id === selectedQuestion.id)!);
        setVotedAnswers(new Set(votedAnswers).add(answerId));
    };

    const handleDeleteQuestion = (questionId: number) => {
        if (window.confirm('Are you sure you want to delete this entire question and all its answers?')) {
            const updatedQuestions = questions.filter(q => q.id !== questionId);
            setQuestions(updatedQuestions);
            if (selectedQuestion?.id === questionId) {
                setSelectedQuestion(null);
            }
        }
    };

    const handleDeleteAnswer = (answerId: number) => {
         if (window.confirm('Are you sure you want to delete this answer?')) {
             if (!selectedQuestion) return;
             const updatedQuestions = questions.map(q => {
                 if (q.id === selectedQuestion.id) {
                     return {
                         ...q,
                         answers: q.answers.filter(a => a.id !== answerId)
                     };
                 }
                 return q;
             });
             setQuestions(updatedQuestions);
             setSelectedQuestion(updatedQuestions.find(q => q.id === selectedQuestion.id)!);
         }
    };

    return (
        <div className="flex flex-col md:flex-row gap-8 h-full">
            {/* Questions List */}
            <div className="w-full md:w-1/3">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-800">{t('forum.questions')}</h2>
                    {user && <Button onClick={() => setAskModalOpen(true)}>{t('forum.askNewQuestion')}</Button>}
                </div>
                <div className="mb-4">
                    <input
                        type="text"
                        placeholder={t('forum.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                </div>
                <Card className="p-0">
                    <ul className="divide-y divide-gray-200">
                        {filteredQuestions.map((q) => (
                            <li key={q.id}>
                                <button
                                    onClick={() => handleSelectQuestion(q)}
                                    className={`w-full text-left p-4 transition-all duration-200 ${selectedQuestion?.id === q.id ? 'bg-green-100 border-l-4 border-green-500' : 'hover:bg-green-50/50 hover:pl-5 border-l-4 border-transparent'}`}
                                >
                                    <h3 className="font-semibold text-gray-800">{q.title[language] || q.title.en}</h3>
                                    <p className="text-sm text-gray-500">{t('forum.askedBy')}: {q.user.name}</p>
                                </button>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>

            {/* Selected Question and Answers */}
            <div className="w-full md:w-2/3">
                {selectedQuestion ? (
                    <Card className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <h3 className="text-2xl font-extrabold text-gray-800 mb-1">{selectedQuestion.title[language] || selectedQuestion.title.en}</h3>
                                <p className="text-sm text-gray-500 mb-4">{t('forum.askedBy')}: {selectedQuestion.user.name}</p>
                            </div>
                             {user?.role === 'admin' && (
                                <button onClick={() => handleDeleteQuestion(selectedQuestion.id)} className="p-2 text-red-500 hover:bg-red-100 rounded-full" title="Delete Question">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            )}
                        </div>
                        <p className="text-gray-700 mb-6 whitespace-pre-wrap">{selectedQuestion.description[language] || selectedQuestion.description.en}</p>
                        
                        <div className="mb-6">
                            <Button onClick={handleAskAI} disabled={isLoadingAi}>
                                {isLoadingAi && <Spinner className="mr-2 h-4 w-4" />}
                                {isLoadingAi ? t('forum.thinking') : t('forum.askAI')}
                            </Button>
                        </div>
                        
                        <div className="flex justify-between items-center mb-4 border-t pt-4">
                            <h4 className="text-lg font-bold text-gray-800">{t('forum.answers')}</h4>
                            <div className="flex items-center gap-2 text-sm">
                                <span className="font-medium text-gray-600">{t('forum.sortBy')}</span>
                                <div className="flex p-0.5 bg-gray-100 rounded-md">
                                    <button onClick={() => setSortBy('newest')} className={`px-3 py-1 rounded font-semibold ${sortBy === 'newest' ? 'bg-white shadow-sm text-green-700' : 'text-gray-500'}`}>{t('forum.newest')}</button>
                                    <button onClick={() => setSortBy('mostVoted')} className={`px-3 py-1 rounded font-semibold ${sortBy === 'mostVoted' ? 'bg-white shadow-sm text-green-700' : 'text-gray-500'}`}>{t('forum.mostVoted')}</button>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* AI Answer */}
                            {(isLoadingAi || aiAnswer) && (
                                <div className="p-4 rounded-lg bg-gradient-to-br from-green-50 via-white to-teal-50 border-l-4 border-green-400 shadow-sm">
                                    <h4 className="font-bold text-green-800 flex items-center">
                                       <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20"><path d="M9.663 2.228a.75.75 0 01.674 0 11.954 11.954 0 005.475 2.193.75.75 0 01.63 1.115 13.455 13.455 0 01-2.012 3.86.75.75 0 01-1.134.116 11.954 11.954 0 00-7.39-2.288.75.75 0 01-.116-1.134 13.455 13.455 0 013.86-2.012A.75.75 0 019.33 4.42a11.954 11.954 0 00.333-2.192zM15 10a5 5 0 11-10 0 5 5 0 0110 0z" /></svg>
                                        {t('forum.aiExpert')}
                                    </h4>
                                    {isLoadingAi && !aiAnswer && <p className="text-gray-600 mt-2">{t('forum.thinking')}...</p>}
                                    <p className="text-gray-800 mt-2 whitespace-pre-wrap">{aiAnswer}</p>
                                </div>
                            )}

                            {/* Human Answers */}
                            {sortedAnswers.map(ans => (
                                <div key={ans.id} className="p-4 rounded-lg bg-gray-50 border flex items-start gap-4 shadow-sm relative">
                                    <div className="flex-grow pr-8">
                                        <h4 className="font-bold text-gray-800">{ans.user.name}</h4>
                                        <p className="text-gray-700 mt-2">{ans.text[language] || ans.text.en}</p>
                                    </div>
                                    <div className="flex-shrink-0 text-center">
                                         <button 
                                            onClick={() => handleVote(ans.id)} 
                                            disabled={!user || votedAnswers.has(ans.id)}
                                            className="flex flex-col items-center p-2 rounded-lg text-gray-500 hover:bg-green-100 hover:text-green-700 disabled:hover:bg-transparent disabled:text-green-600 disabled:cursor-not-allowed transition-colors duration-200"
                                            title={!user ? t('forum.loginToVote') : ''}
                                         >
                                            <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 ${votedAnswers.has(ans.id) ? 'text-green-600' : ''}`} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.707-6.707l2.147-2.147a.5.5 0 00-.708-.708L10 9.293 8.854 8.146a.5.5 0 10-.708.708l1.5 1.5a.5.5 0 00.708 0z" clipRule="evenodd" /></svg>
                                            <span className={`text-sm font-bold mt-1 ${votedAnswers.has(ans.id) ? 'text-green-600' : ''}`}>{ans.votes}</span>
                                         </button>
                                    </div>
                                    {user?.role === 'admin' && (
                                        <button onClick={() => handleDeleteAnswer(ans.id)} className="absolute top-2 right-2 p-1 text-red-500 hover:bg-red-100 rounded-full" title="Delete Answer">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                        </button>
                                    )}
                                </div>
                            ))}
                            
                             {/* Add new answer form */}
                            {user && (
                                <form onSubmit={handleNewAnswerSubmit} className="mt-6">
                                    <textarea
                                        value={newAnswer}
                                        onChange={(e) => setNewAnswer(e.target.value)}
                                        placeholder={t('forum.addYourAnswer')}
                                        className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                        rows={3}
                                    />
                                    <Button type="submit" className="mt-2" disabled={!newAnswer.trim()}>{t('forum.submitAnswer')}</Button>
                                </form>
                            )}

                        </div>
                    </Card>
                ) : (
                    <Card className="p-10 text-center text-gray-500">
                        <p>{t('forum.selectQuestion')}</p>
                    </Card>
                )}
            </div>

            {/* Ask New Question Modal */}
            <Modal isOpen={isAskModalOpen} onClose={() => setAskModalOpen(false)} title={t('forum.askNewQuestion')}>
                <form onSubmit={handleNewQuestionSubmit} noValidate>
                    <div className="mb-4">
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">{t('forum.questionTitle')}</label>
                        <input type="text" name="title" id="title" value={newQuestion.title} onChange={(e) => setNewQuestion({...newQuestion, title: e.target.value})} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                        {errors.title && <p className="text-red-600 text-xs mt-1">{errors.title}</p>}
                    </div>
                    <div className="mb-6">
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">{t('forum.questionDescription')}</label>
                        <textarea name="description" id="description" value={newQuestion.description} onChange={(e) => setNewQuestion({...newQuestion, description: e.target.value})} rows={5} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                         {errors.description && <p className="text-red-600 text-xs mt-1">{errors.description}</p>}
                    </div>
                    <Button type="submit" className="w-full">{t('forum.submitQuestion')}</Button>
                </form>
            </Modal>
        </div>
    );
};

export default Forum;