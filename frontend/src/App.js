import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import axios from 'axios';
import { MessageCircle, BookOpen, Trophy, Sparkles, Send, RotateCcw, Moon, Sun, Languages, Palette } from 'lucide-react';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Badge } from './components/ui/badge';
import { Switch } from './components/ui/switch';
import './App.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SUBJECTS = {
  en: ['Mathematics', 'Science', 'English Language Arts', 'Social Studies', 'Biology', 'Chemistry', 'Physics', 'History', 'Geography'],
  ta: ['கணிதம்', 'அறிவியல்', 'தமிழ்', 'சமூக அறிவியல்', 'உயிரியல்', 'வேதியியல்', 'இயற்பியல்', 'வரலாறு', 'புவியியல்']
};

const SUBJECTS_MAP = {
  'கணிதம்': 'Mathematics',
  'அறிவியல்': 'Science', 
  'தமிழ்': 'Tamil Language Arts',
  'சமூக அறிவியல்': 'Social Studies',
  'உயிரியல்': 'Biology',
  'வேதியியல்': 'Chemistry',
  'இயற்பியல்': 'Physics',
  'வரலாறு': 'History',
  'புவியியல்': 'Geography'
};

const TRANSLATIONS = {
  en: {
    title: 'Ask Me Buddy',
    subtitle: 'Your AI Study Companion',
    chat: 'Chat',
    quiz: 'Quiz',
    chooseSubject: 'Choose Your Subject',
    selectSubject: 'Select a subject to get started...',
    chatWith: 'Chat with Ask Me Buddy',
    studyTips: 'Study Tips',
    askSpecific: 'Ask Specific Questions',
    askSpecificDesc: 'Instead of "Help with math", try "How do I solve quadratic equations?"',
    showWork: 'Show Your Work',
    showWorkDesc: 'Share what you\'ve tried so I can help you better!',
    takeQuizzes: 'Take Quizzes', 
    takeQuizzesDesc: 'Test your knowledge with our interactive quiz feature!',
    welcomeMessage: "Hi! I'm Ask Me Buddy, your AI tutor! 🎓 I'm here to help you with homework, answer questions, and make learning fun. What subject would you like to work on today?",
    inputPlaceholder: 'Ask me anything about your homework...',
    createQuiz: 'Create Your Quiz',
    createQuizDesc: 'Test your knowledge with a personalized quiz!',
    quizTopic: 'Quiz Topic',
    topicPlaceholder: 'e.g., Algebraic Equations, World War II, Cell Biology...',
    difficultyLevel: 'Difficulty Level',
    easy: 'Easy',
    medium: 'Medium', 
    hard: 'Hard',
    generateQuiz: 'Generate Quiz',
    generatingQuiz: 'Generating Quiz...',
    newQuiz: 'New Quiz',
    submitQuiz: 'Submit Quiz',
    quizComplete: 'Quiz Complete!',
    scored: 'You scored',
    outOf: 'out of',
    tryAnother: 'Try Another Quiz',
    darkMode: 'Dark Mode',
    language: 'Language',
    english: 'English',
    tamil: 'தமிழ்'
  },
  ta: {
    title: 'என்னைக் கேள் நண்பா',
    subtitle: 'உங்கள் AI படிப்பு துணைவன்',
    chat: 'அரட்டை',
    quiz: 'வினாடி வினா',
    chooseSubject: 'உங்கள் பாடத்தை தேர்வு செய்யுங்கள்',
    selectSubject: 'தொடங்க ஒரு பாடத்தை தேர்வு செய்யுங்கள்...',
    chatWith: 'என்னைக் கேள் நண்பாவுடன் அரட்டை',
    studyTips: 'படிப்பு குறிப்புகள்',
    askSpecific: 'குறிப்பிட்ட கேள்விகள் கேளுங்கள்',
    askSpecificDesc: '"கணிதத்தில் உதவி" என்பதற்கு பதிலாக "இருபடி சமன்பாடுகளை எப்படி தீர்ப்பது?" என்று கேளுங்கள்',
    showWork: 'உங்கள் வேலையை காட்டுங்கள்',
    showWorkDesc: 'நீங்கள் என்ன முயற்சித்தீர்கள் என்பதை பகிருங்கள், அதனால் நான் உங்களுக்கு சிறப்பாக உதவ முடியும்!',
    takeQuizzes: 'வினாடி வினா எடுங்கள்',
    takeQuizzesDesc: 'எங்கள் ஊடாடும் வினாடி வினா அம்சத்துடன் உங்கள் அறிவை சோதிக்கவும்!',
    welcomeMessage: "வணக்கம்! நான் என்னைக் கேள் நண்பா, உங்கள் AI ஆசிரியர்! 🎓 வீட்டுப்பாடத்தில் உதவ, கேள்விகளுக்கு பதிலளிக்க, கற்றலை வேடிக்கையாக்க நான் இங்கே இருக்கிறேன். இன்று எந்த பாடத்தில் வேலை செய்ய விரும்புகிறீர்கள்?",
    inputPlaceholder: 'உங்கள் வீட்டுப்பாடத்தைப் பற்றி என்னிடம் எதுவும் கேளுங்கள்...',
    createQuiz: 'உங்கள் வினாடி வினாவை உருவாக்குங்கள்',
    createQuizDesc: 'தனிப்பயனாக்கப்பட்ட வினாடி வினாவுடன் உங்கள் அறிவை சோதிக்கவும்!',
    quizTopic: 'வினாடி வினா தலைப்பு',
    topicPlaceholder: 'உதா., இயற்கணித சமன்பாடுகள், இரண்டாம் உலகப் போர், செல் உயிரியல்...',
    difficultyLevel: 'கஷ்ட நிலை',
    easy: 'எளிது',
    medium: 'நடுத்தரம்',
    hard: 'கடினம்',
    generateQuiz: 'வினாடி வினா உருவாக்கு',
    generatingQuiz: 'வினாடி வினா உருவாக்குகிறது...',
    newQuiz: 'புதிய வினாடி வினா',
    submitQuiz: 'வினாடி வினா சமர்பிக்கவும்',
    quizComplete: 'வினாடி வினா முடிந்தது!',
    scored: 'நீங்கள் பெற்றுள்ளீர்கள்', 
    outOf: 'இல்',
    tryAnother: 'மற்றொரு வினாடி வினா முயற்சிக்கவும்',
    darkMode: 'இருண்ட பயன்முறை',
    language: 'மொழி',
    english: 'English',
    tamil: 'தமிழ்'
  }
};

// Generate session ID
const generateSessionId = () => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const ChatBubble = ({ message, isUser, darkMode }) => (
  <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 animate-slideUp`}>
    <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-lg transition-all duration-300 hover:shadow-xl ${
      isUser 
        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white ml-4 hover:from-blue-600 hover:to-purple-700' 
        : darkMode
          ? 'bg-gray-800 border border-gray-700 text-gray-100 mr-4 hover:bg-gray-750'
          : 'bg-white border border-gray-100 text-gray-800 mr-4 hover:bg-gray-50'
    }`}>
      <p className="text-sm leading-relaxed">{message}</p>
    </div>
  </div>
);

const QuizCard = ({ question, onAnswer, answered, selectedAnswer, result, darkMode, lang }) => (
  <Card className={`mb-6 shadow-lg border-0 transition-all duration-300 hover:shadow-xl ${
    darkMode 
      ? 'bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700' 
      : 'bg-gradient-to-br from-white to-blue-50'
  }`}>
    <CardHeader>
      <CardTitle className={`text-lg ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>
        {question.question}
      </CardTitle>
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
                  ? 'bg-green-100 border-green-500 text-green-800 dark:bg-green-900 dark:border-green-400 dark:text-green-200'
                  : index === selectedAnswer && index !== question.correct_answer
                  ? 'bg-red-100 border-red-500 text-red-800 dark:bg-red-900 dark:border-red-400 dark:text-red-200'
                  : darkMode
                  ? 'bg-gray-700 border-gray-600 text-gray-300'
                  : 'bg-gray-50 border-gray-200 text-gray-600'
                : darkMode
                ? 'bg-gray-700 border-gray-600 hover:border-blue-400 hover:bg-gray-600 text-gray-100'
                : 'bg-white border-gray-200 hover:border-blue-400 hover:bg-blue-50 text-gray-800'
            }`}
          >
            <span className="font-medium mr-2">{String.fromCharCode(65 + index)}.</span>
            {option}
          </button>
        ))}
      </div>
      {answered && result && (
        <div className={`mt-4 p-3 rounded-xl border ${
          darkMode 
            ? 'bg-blue-900 border-blue-700 text-blue-200' 
            : 'bg-blue-50 border-blue-200 text-blue-800'
        }`}>
          <p className="text-sm">{result.explanation}</p>
        </div>
      )}
    </CardContent>
  </Card>
);

const RobotBackground = ({ darkMode }) => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
    {/* Animated Robot 1 - Top Right */}
    <div className="absolute top-20 right-10 opacity-20 animate-float">
      <img 
        src="https://images.unsplash.com/photo-1589254066007-898d52d910d3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHw0fHxmcmllbmRseSUyMHJvYm90fGVufDB8fHx8MTc1NTY2MzQ4Mnww&ixlib=rb-4.1.0&q=85"
        alt="Friendly Robot"
        className="w-32 h-32 object-contain transform rotate-12 hover:rotate-0 transition-transform duration-1000"
      />
    </div>
    
    {/* Animated Robot 2 - Bottom Left */}
    <div className="absolute bottom-20 left-10 opacity-15 animate-bounce-slow">
      <img 
        src="https://images.unsplash.com/photo-1603356033288-acfcb54801e6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njd8MHwxfHNlYXJjaHwxfHxlZHVjYXRpb25hbCUyMHJvYm90fGVufDB8fHx8MTc1NTY2MzQ4OXww&ixlib=rb-4.1.0&q=85"
        alt="Educational Robot" 
        className="w-28 h-28 object-contain transform -rotate-12 hover:rotate-0 transition-transform duration-1000"
      />
    </div>
    
    {/* Animated Robot 3 - Center Right */}
    <div className="absolute top-1/2 right-5 opacity-10 animate-pulse-slow">
      <img 
        src="https://images.unsplash.com/photo-1485827404703-89b55fcc595e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwxfHxmcmllbmRseSUyMHJvYm90fGVufDB8fHx8MTc1NTY2MzQ4Mnww&ixlib=rb-4.1.0&q=85"
        alt="Humanoid Robot"
        className="w-24 h-24 object-contain transform hover:scale-110 transition-transform duration-500"
      />
    </div>
    
    {/* Floating Particles */}
    <div className="absolute inset-0">
      {[...Array(15)].map((_, i) => (
        <div
          key={i}
          className={`absolute w-2 h-2 rounded-full ${
            darkMode ? 'bg-blue-400' : 'bg-purple-400'
          } opacity-30 animate-float-random`}
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${3 + Math.random() * 4}s`
          }}
        />
      ))}
    </div>
  </div>
);

const AskMeBuddy = () => {
  const [currentView, setCurrentView] = useState('chat');
  const [sessionId] = useState(() => generateSessionId());
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState('en');
  
  // Quiz states
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResults, setQuizResults] = useState({});
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizTopic, setQuizTopic] = useState('');
  const [quizDifficulty, setQuizDifficulty] = useState('medium');
  
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    // Load theme preference
    const savedTheme = localStorage.getItem('askmebuddy-theme');
    const savedLang = localStorage.getItem('askmebuddy-language');
    if (savedTheme) setDarkMode(savedTheme === 'dark');
    if (savedLang) setLanguage(savedLang);

    // Apply dark mode to document
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    // Initial welcome message based on language
    setMessages([{
      id: 'welcome',
      message: t.welcomeMessage,
      sender: 'tutor',
      timestamp: new Date()
    }]);
  }, [language]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('askmebuddy-theme', newMode ? 'dark' : 'light');
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const toggleLanguage = () => {
    const newLang = language === 'en' ? 'ta' : 'en';
    setLanguage(newLang);
    localStorage.setItem('askmebuddy-language', newLang);
    setSelectedSubject(''); // Reset subject selection when language changes
  };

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
      // Map Tamil subject to English for API
      const apiSubject = language === 'ta' && SUBJECTS_MAP[selectedSubject] 
        ? SUBJECTS_MAP[selectedSubject] 
        : selectedSubject;

      // Add language context to the message if Tamil is selected
      const messageWithContext = language === 'ta' 
        ? `Please respond in Tamil language. Student's question: ${inputMessage}`
        : inputMessage;

      const response = await axios.post(`${API}/chat`, {
        session_id: sessionId,
        message: messageWithContext,
        subject: apiSubject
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
        message: language === 'ta' 
          ? "மன்னிக்கவும், இப்போது இணைப்பில் சிக்கல் உள்ளது. மீண்டும் முயற்சிக்கவும்!"
          : "Sorry, I'm having trouble connecting right now. Please try again!",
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
      // Map Tamil subject to English for API
      const apiSubject = language === 'ta' && SUBJECTS_MAP[selectedSubject] 
        ? SUBJECTS_MAP[selectedSubject] 
        : selectedSubject;

      const response = await axios.post(`${API}/quiz/generate`, {
        subject: apiSubject,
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
    setQuizAnswers([]);
    setQuizResults({});
    setQuizCompleted(false);
    setQuizTopic('');
  };

  return (
    <div className={`min-h-screen transition-all duration-500 ${
      darkMode 
        ? 'bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900' 
        : 'bg-gradient-to-br from-indigo-50 via-white to-cyan-50'
    }`}>
      {/* Robot Background */}
      <RobotBackground darkMode={darkMode} />
      
      {/* Main Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className={`shadow-xl border-b-2 transition-all duration-500 ${
          darkMode 
            ? 'bg-gray-800/90 backdrop-blur-lg border-gray-700' 
            : 'bg-white/90 backdrop-blur-lg border-blue-100'
        }`}>
          <div className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow duration-300">
                  <Sparkles className="w-7 h-7 text-white animate-pulse" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                    {t.title}
                  </h1>
                  <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    {t.subtitle}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                {/* Language Toggle */}
                <div className="flex items-center space-x-2">
                  <Languages className={`w-4 h-4 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`} />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleLanguage}
                    className={`px-3 py-1 rounded-full ${
                      darkMode ? 'hover:bg-gray-700 text-gray-300' : 'hover:bg-gray-100'
                    }`}
                  >
                    {language === 'en' ? 'தமிழ்' : 'English'}
                  </Button>
                </div>

                {/* Dark Mode Toggle */}
                <div className="flex items-center space-x-2">
                  <Sun className={`w-4 h-4 ${darkMode ? 'text-gray-500' : 'text-yellow-500'}`} />
                  <Switch
                    checked={darkMode}
                    onCheckedChange={toggleDarkMode}
                    className="data-[state=checked]:bg-blue-600"
                  />
                  <Moon className={`w-4 h-4 ${darkMode ? 'text-blue-400' : 'text-gray-500'}`} />
                </div>
                
                {/* Navigation */}
                <div className="flex space-x-2">
                  <Button
                    variant={currentView === 'chat' ? 'default' : 'outline'}
                    onClick={() => setCurrentView('chat')}
                    className="flex items-center space-x-2 rounded-full hover:shadow-lg transition-all duration-300"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t.chat}</span>
                  </Button>
                  <Button
                    variant={currentView === 'quiz' ? 'default' : 'outline'}
                    onClick={() => setCurrentView('quiz')}
                    className="flex items-center space-x-2 rounded-full hover:shadow-lg transition-all duration-300"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>{t.quiz}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-6xl mx-auto px-4 py-6">
          {/* Subject Selection */}
          <Card className={`mb-6 shadow-xl border-0 transition-all duration-500 hover:shadow-2xl ${
            darkMode 
              ? 'bg-gradient-to-r from-gray-800/80 to-gray-700/80 backdrop-blur-lg' 
              : 'bg-gradient-to-r from-blue-50/80 to-indigo-50/80 backdrop-blur-lg'
          }`}>
            <CardHeader>
              <CardTitle className={`flex items-center space-x-2 ${
                darkMode ? 'text-gray-100' : 'text-gray-800'
              }`}>
                <BookOpen className="w-5 h-5 text-blue-600" />
                <span>{t.chooseSubject}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger className={`w-full transition-all duration-300 ${
                  darkMode 
                    ? 'bg-gray-700 border-gray-600 text-gray-100 hover:bg-gray-600' 
                    : 'bg-white border-blue-200 hover:bg-blue-50'
                }`}>
                  <SelectValue placeholder={t.selectSubject} />
                </SelectTrigger>
                <SelectContent className={darkMode ? 'bg-gray-800 border-gray-700' : ''}>
                  {SUBJECTS[language].map((subject, index) => (
                    <SelectItem key={index} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Chat View */}
          {currentView === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card className={`h-[600px] flex flex-col shadow-2xl border-0 transition-all duration-500 ${
                  darkMode 
                    ? 'bg-gradient-to-b from-gray-800/90 to-gray-900/90 backdrop-blur-lg' 
                    : 'bg-gradient-to-b from-white/90 to-gray-50/90 backdrop-blur-lg'
                }`}>
                  <CardHeader className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-t-lg">
                    <CardTitle className="flex items-center space-x-2">
                      <MessageCircle className="w-5 h-5" />
                      <span>{t.chatWith}</span>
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
                          darkMode={darkMode}
                        />
                      ))}
                      {isLoading && (
                        <div className="flex justify-start">
                          <div className={`shadow-lg border rounded-2xl px-4 py-3 mr-4 ${
                            darkMode 
                              ? 'bg-gray-800 border-gray-700' 
                              : 'bg-white border-gray-100'
                          }`}>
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
                    
                    <div className={`p-4 border-t transition-all duration-300 ${
                      darkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white/50 border-gray-200'
                    }`}>
                      <div className="flex space-x-2">
                        <input
                          ref={inputRef}
                          type="text"
                          value={inputMessage}
                          onChange={(e) => setInputMessage(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                          placeholder={t.inputPlaceholder}
                          className={`flex-1 px-4 py-3 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300 ${
                            darkMode 
                              ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400' 
                              : 'bg-white border-gray-200 text-gray-800'
                          }`}
                          disabled={isLoading}
                        />
                        <Button
                          onClick={sendMessage}
                          disabled={isLoading || !inputMessage.trim()}
                          className="px-6 py-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300"
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div>
                <Card className={`shadow-xl border-0 transition-all duration-500 ${
                  darkMode 
                    ? 'bg-gradient-to-br from-green-900/80 to-blue-900/80 backdrop-blur-lg' 
                    : 'bg-gradient-to-br from-green-50/80 to-blue-50/80 backdrop-blur-lg'
                }`}>
                  <CardHeader>
                    <CardTitle className={`${darkMode ? 'text-green-300' : 'text-green-700'}`}>
                      💡 {t.studyTips}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className={`p-3 rounded-lg border transition-all duration-300 hover:shadow-md ${
                      darkMode 
                        ? 'bg-gray-800/50 border-green-700 hover:bg-gray-700/50' 
                        : 'bg-white border-green-200 hover:bg-green-50'
                    }`}>
                      <h4 className={`font-semibold mb-1 ${
                        darkMode ? 'text-green-300' : 'text-green-800'
                      }`}>
                        {t.askSpecific}
                      </h4>
                      <p className={`text-sm ${darkMode ? 'text-green-200' : 'text-green-700'}`}>
                        {t.askSpecificDesc}
                      </p>
                    </div>
                    <div className={`p-3 rounded-lg border transition-all duration-300 hover:shadow-md ${
                      darkMode 
                        ? 'bg-gray-800/50 border-blue-700 hover:bg-gray-700/50' 
                        : 'bg-white border-blue-200 hover:bg-blue-50'
                    }`}>
                      <h4 className={`font-semibold mb-1 ${
                        darkMode ? 'text-blue-300' : 'text-blue-800'
                      }`}>
                        {t.showWork}
                      </h4>
                      <p className={`text-sm ${darkMode ? 'text-blue-200' : 'text-blue-700'}`}>
                        {t.showWorkDesc}
                      </p>
                    </div>
                    <div className={`p-3 rounded-lg border transition-all duration-300 hover:shadow-md ${
                      darkMode 
                        ? 'bg-gray-800/50 border-purple-700 hover:bg-gray-700/50' 
                        : 'bg-white border-purple-200 hover:bg-purple-50'
                    }`}>
                      <h4 className={`font-semibold mb-1 ${
                        darkMode ? 'text-purple-300' : 'text-purple-800'
                      }`}>
                        {t.takeQuizzes}
                      </h4>
                      <p className={`text-sm ${darkMode ? 'text-purple-200' : 'text-purple-700'}`}>
                        {t.takeQuizzesDesc}
                      </p>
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
                <Card className={`shadow-2xl border-0 transition-all duration-500 ${
                  darkMode 
                    ? 'bg-gradient-to-br from-yellow-900/80 to-orange-900/80 backdrop-blur-lg' 
                    : 'bg-gradient-to-br from-yellow-50/80 to-orange-50/80 backdrop-blur-lg'
                }`}>
                  <CardHeader>
                    <CardTitle className={`flex items-center space-x-2 ${
                      darkMode ? 'text-orange-300' : 'text-orange-800'
                    }`}>
                      <Trophy className="w-6 h-6" />
                      <span>{t.createQuiz}</span>
                    </CardTitle>
                    <CardDescription className={darkMode ? 'text-orange-200' : 'text-orange-600'}>
                      {t.createQuizDesc}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        darkMode ? 'text-gray-200' : 'text-gray-700'
                      }`}>
                        {t.quizTopic}
                      </label>
                      <input
                        type="text"
                        value={quizTopic}
                        onChange={(e) => setQuizTopic(e.target.value)}
                        placeholder={t.topicPlaceholder}
                        className={`w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 ${
                          darkMode 
                            ? 'bg-gray-700 border-gray-600 text-gray-100 placeholder-gray-400' 
                            : 'bg-white border-gray-200 text-gray-800'
                        }`}
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-2 ${
                        darkMode ? 'text-gray-200' : 'text-gray-700'
                      }`}>
                        {t.difficultyLevel}
                      </label>
                      <Select value={quizDifficulty} onValueChange={setQuizDifficulty}>
                        <SelectTrigger className={`transition-all duration-300 ${
                          darkMode 
                            ? 'bg-gray-700 border-gray-600 text-gray-100' 
                            : 'bg-white border-gray-200'
                        }`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className={darkMode ? 'bg-gray-800 border-gray-700' : ''}>
                          <SelectItem value="easy">{t.easy}</SelectItem>
                          <SelectItem value="medium">{t.medium}</SelectItem>
                          <SelectItem value="hard">{t.hard}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Button
                      onClick={generateQuiz}
                      disabled={!selectedSubject || !quizTopic || isLoading}
                      className="w-full py-3 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                      {isLoading ? t.generatingQuiz : t.generateQuiz}
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h2 className={`text-2xl font-bold ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                        {selectedSubject} {t.quiz}
                      </h2>
                      <p className={`${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {language === 'ta' ? 'தலைப்பு' : 'Topic'}: {quizTopic} • {language === 'ta' ? 'கஷ்டம்' : 'Difficulty'}: {t[quizDifficulty]}
                      </p>
                    </div>
                    <Button
                      onClick={resetQuiz}
                      variant="outline"
                      className="flex items-center space-x-2 rounded-full hover:shadow-lg transition-all duration-300"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{t.newQuiz}</span>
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
                        darkMode={darkMode}
                        lang={language}
                      />
                    ))}
                  </div>
                  
                  {Object.keys(quizAnswers).length === quizQuestions.length && !quizCompleted && (
                    <div className="text-center">
                      <Button
                        onClick={submitQuiz}
                        className="px-8 py-3 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 rounded-full shadow-lg hover:shadow-xl transition-all duration-300"
                      >
                        {t.submitQuiz}
                      </Button>
                    </div>
                  )}
                  
                  {quizCompleted && (
                    <Card className={`shadow-xl border-0 transition-all duration-500 ${
                      darkMode 
                        ? 'bg-gradient-to-r from-green-900/80 to-blue-900/80 backdrop-blur-lg' 
                        : 'bg-gradient-to-r from-green-50/80 to-blue-50/80 backdrop-blur-lg'
                    }`}>
                      <CardHeader>
                        <CardTitle className={`text-center ${
                          darkMode ? 'text-green-300' : 'text-green-800'
                        }`}>
                          🎉 {t.quizComplete}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="text-center">
                        <p className={`text-lg mb-4 ${darkMode ? 'text-gray-100' : 'text-gray-800'}`}>
                          {t.scored} {Object.values(quizResults).filter(r => r.correct).length} {t.outOf} {quizQuestions.length}!
                        </p>
                        <Button
                          onClick={resetQuiz}
                          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 rounded-full shadow-lg hover:shadow-xl transition-all duration-300"
                        >
                          {t.tryAnother}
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
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AskMeBuddy />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;