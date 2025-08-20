import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { MessageCircle, BookOpen, Trophy, Sparkles, Send, RotateCcw } from 'lucide-react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Badge } from './components/ui/badge';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SUBJECTS = [
  'Mathematics', 'Science', 'English Language Arts', 'Social Studies',
  'Biology', 'Chemistry', 'Physics', 'History', 'Geography'
];

// Generate session ID
const generateSessionId = () => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const ChatBubble = ({ message, isUser }) => (
  <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
    <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
      isUser 
        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white ml-4' 
        : 'bg-white shadow-lg border border-gray-100 text-gray-800 mr-4'
    }`}>
      <p className="text-sm leading-relaxed">{message}</p>
    </div>
  </div>
);

const QuizCard = ({ question, onAnswer, answered, selectedAnswer, result }) => (
  <Card className="mb-6 shadow-lg border-0 bg-gradient-to-br from-white to-blue-50">
    <CardHeader>
      <CardTitle className="text-lg text-gray-800">{question.question}</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => !answered && onAnswer(index)}
            disabled={answered}
            className={`w-full p-3 text-left rounded-xl border-2 transition-all duration-200 ${
              answered
                ? index === question.correct_answer
                  ? 'bg-green-100 border-green-500 text-green-800'
                  : index === selectedAnswer && index !== question.correct_answer
                  ? 'bg-red-100 border-red-500 text-red-800'
                  : 'bg-gray-50 border-gray-200 text-gray-600'
                : 'bg-white border-gray-200 hover:border-blue-400 hover:bg-blue-50 text-gray-800'
            }`}
          >
            <span className="font-medium mr-2">{String.fromCharCode(65 + index)}.</span>
            {option}
          </button>
        ))}
      </div>
      {answered && result && (
        <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-200">
          <p className="text-sm text-blue-800">{result.explanation}</p>
        </div>
      )}
    </CardContent>
  </Card>
);

const LearnPal = () => {
  const [currentView, setCurrentView] = useState('chat');
  const [sessionId] = useState(() => generateSessionId());
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Quiz states
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResults, setQuizResults] = useState({});
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizTopic, setQuizTopic] = useState('');
  const [quizDifficulty, setQuizDifficulty] = useState('medium');
  
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    // Initial welcome message
    setMessages([{
      id: 'welcome',
      message: "Hi! I'm LearnPal, your AI tutor! 🎓 I'm here to help you with homework, answer questions, and make learning fun. What subject would you like to work on today?",
      sender: 'tutor',
      timestamp: new Date()
    }]);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      message: inputMessage,
      sender: 'student',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        session_id: sessionId,
        message: inputMessage,
        subject: selectedSubject
      });

      const tutorMessage = {
        id: Date.now() + 1,
        message: response.data.response,
        sender: 'tutor',
        timestamp: new Date()
      };

      setMessages(prev => [...prev, tutorMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        message: "Sorry, I'm having trouble connecting right now. Please try again!",
        sender: 'tutor',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setInputMessage('');
      inputRef.current?.focus();
    }
  };

  const generateQuiz = async () => {
    if (!selectedSubject || !quizTopic) return;

    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/generate`, {
        subject: selectedSubject,
        topic: quizTopic,
        difficulty: quizDifficulty,
        num_questions: 5
      });

      setQuizQuestions(response.data);
      setQuizAnswers({});
      setQuizResults({});
      setQuizCompleted(false);
    } catch (error) {
      console.error('Error generating quiz:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuizAnswer = (questionId, answerIndex) => {
    setQuizAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const submitQuiz = async () => {
    const answers = Object.entries(quizAnswers).map(([questionId, selectedAnswer]) => ({
      question_id: questionId,
      selected_answer: selectedAnswer
    }));

    try {
      const response = await axios.post(`${API}/quiz/check`, answers);
      const resultsMap = {};
      response.data.forEach(result => {
        resultsMap[result.question_id] = result;
      });
      setQuizResults(resultsMap);
      setQuizCompleted(true);
    } catch (error) {
      console.error('Error submitting quiz:', error);
    }
  };

  const resetQuiz = () => {
    setQuizQuestions([]);
    setQuizAnswers({});
    setQuizResults({});
    setQuizCompleted(false);
    setQuizTopic('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b-2 border-blue-100">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">LearnPal</h1>
                <p className="text-sm text-gray-600">Your AI Study Buddy</p>
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Button
                variant={currentView === 'chat' ? 'default' : 'outline'}
                onClick={() => setCurrentView('chat')}
                className="flex items-center space-x-2 rounded-full"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat</span>
              </Button>
              <Button
                variant={currentView === 'quiz' ? 'default' : 'outline'}
                onClick={() => setCurrentView('quiz')}
                className="flex items-center space-x-2 rounded-full"
              >
                <Trophy className="w-4 h-4" />
                <span>Quiz</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Subject Selection */}
        <Card className="mb-6 shadow-lg bg-gradient-to-r from-blue-50 to-indigo-50 border-0">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-800">
              <BookOpen className="w-5 h-5 text-blue-600" />
              <span>Choose Your Subject</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedSubject} onValueChange={setSelectedSubject}>
              <SelectTrigger className="w-full bg-white border-blue-200">
                <SelectValue placeholder="Select a subject to get started..." />
              </SelectTrigger>
              <SelectContent>
                {SUBJECTS.map(subject => (
                  <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Chat View */}
        {currentView === 'chat' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card className="h-[600px] flex flex-col shadow-xl border-0 bg-gradient-to-b from-white to-gray-50">
                <CardHeader className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-t-lg">
                  <CardTitle className="flex items-center space-x-2">
                    <MessageCircle className="w-5 h-5" />
                    <span>Chat with LearnPal</span>
                    {selectedSubject && (
                      <Badge variant="secondary" className="bg-white/20 text-white">
                        {selectedSubject}
                      </Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col p-0">
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg) => (
                      <ChatBubble
                        key={msg.id}
                        message={msg.message}
                        isUser={msg.sender === 'student'}
                      />
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-white shadow-lg border border-gray-100 rounded-2xl px-4 py-3 mr-4">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  
                  <div className="p-4 border-t bg-white">
                    <div className="flex space-x-2">
                      <input
                        ref={inputRef}
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                        placeholder="Ask me anything about your homework..."
                        className="flex-1 px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={isLoading}
                      />
                      <Button
                        onClick={sendMessage}
                        disabled={isLoading || !inputMessage.trim()}
                        className="px-6 py-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div>
              <Card className="shadow-lg border-0 bg-gradient-to-br from-green-50 to-blue-50">
                <CardHeader>
                  <CardTitle className="text-green-700">💡 Study Tips</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3 bg-white rounded-lg border border-green-200">
                    <h4 className="font-semibold text-green-800 mb-1">Ask Specific Questions</h4>
                    <p className="text-sm text-green-700">Instead of "Help with math", try "How do I solve quadratic equations?"</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-blue-200">
                    <h4 className="font-semibold text-blue-800 mb-1">Show Your Work</h4>
                    <p className="text-sm text-blue-700">Share what you've tried so I can help you better!</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-purple-200">
                    <h4 className="font-semibold text-purple-800 mb-1">Take Quizzes</h4>
                    <p className="text-sm text-purple-700">Test your knowledge with our interactive quiz feature!</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Quiz View */}
        {currentView === 'quiz' && (
          <div className="space-y-6">
            {!quizQuestions.length ? (
              <Card className="shadow-xl border-0 bg-gradient-to-br from-yellow-50 to-orange-50">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 text-orange-800">
                    <Trophy className="w-6 h-6" />
                    <span>Create Your Quiz</span>
                  </CardTitle>
                  <CardDescription className="text-orange-600">
                    Test your knowledge with a personalized quiz!
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Quiz Topic</label>
                    <input
                      type="text"
                      value={quizTopic}
                      onChange={(e) => setQuizTopic(e.target.value)}
                      placeholder="e.g., Algebraic Equations, World War II, Cell Biology..."
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty Level</label>
                    <Select value={quizDifficulty} onValueChange={setQuizDifficulty}>
                      <SelectTrigger className="bg-white border-gray-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Button
                    onClick={generateQuiz}
                    disabled={!selectedSubject || !quizTopic || isLoading}
                    className="w-full py-3 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 rounded-xl"
                  >
                    {isLoading ? 'Generating Quiz...' : 'Generate Quiz'}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">{selectedSubject} Quiz</h2>
                    <p className="text-gray-600">Topic: {quizTopic} • Difficulty: {quizDifficulty}</p>
                  </div>
                  <Button
                    onClick={resetQuiz}
                    variant="outline"
                    className="flex items-center space-x-2 rounded-full"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>New Quiz</span>
                  </Button>
                </div>
                
                <div className="space-y-6">
                  {quizQuestions.map((question, index) => (
                    <QuizCard
                      key={question.id}
                      question={question}
                      onAnswer={(answerIndex) => handleQuizAnswer(question.id, answerIndex)}
                      answered={quizCompleted}
                      selectedAnswer={quizAnswers[question.id]}
                      result={quizResults[question.id]}
                    />
                  ))}
                </div>
                
                {Object.keys(quizAnswers).length === quizQuestions.length && !quizCompleted && (
                  <div className="text-center">
                    <Button
                      onClick={submitQuiz}
                      className="px-8 py-3 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 rounded-full"
                    >
                      Submit Quiz
                    </Button>
                  </div>
                )}
                
                {quizCompleted && (
                  <Card className="shadow-lg border-0 bg-gradient-to-r from-green-50 to-blue-50">
                    <CardHeader>
                      <CardTitle className="text-center text-green-800">🎉 Quiz Complete!</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                      <p className="text-lg text-gray-800 mb-4">
                        You scored {Object.values(quizResults).filter(r => r.correct).length} out of {quizQuestions.length}!
                      </p>
                      <Button
                        onClick={resetQuiz}
                        className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 rounded-full"
                      >
                        Try Another Quiz
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LearnPal />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;