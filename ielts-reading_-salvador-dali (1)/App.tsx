import React, { useState, useEffect, useCallback } from 'react';
import { paragraphs, questions } from './data';
import { AppState, QuestionColumn } from './types';
import QuestionList from './components/QuestionList';

// Durations in seconds
const ANSWER_TIME = 1.2 * 60; // 72s
const REVIEW_TIME = 2.5 * 60; // 150s

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppState['phase']>('INTRO');
  const [currentParaIndex, setCurrentParaIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string | string[]>>({});
  const [score, setScore] = useState(0);

  // Initialize Q17 as array
  useEffect(() => {
    setUserAnswers(prev => ({ ...prev, 17: [] }));
  }, []);

  const startApp = () => {
    setPhase('READING');
    setCurrentParaIndex(0);
    setTimeLeft(paragraphs[0].readTimeSeconds);
  };

  const resetTest = () => {
    setPhase('INTRO');
    setCurrentParaIndex(0);
    setTimeLeft(0);
    setUserAnswers({ 17: [] });
    setScore(0);
  };

  const calculateScore = useCallback(() => {
    let correctCount = 0;
    questions.forEach(q => {
      const uAns = userAnswers[q.id];
      if (!uAns) return;

      if (q.type === 'MULTI_SELECT') {
        // ID 17 is the special case for Q17-18
        // The user selects 2 letters. The answer key is ['C', 'D'].
        // Logic: If user selected C and D, they get 2 points (one for 17, one for 18 effectively).
        // Since we grouped them into ID 17, we count how many match.
        const userArr = uAns as string[];
        const correctArr = q.correctAnswer as string[];
        let matches = 0;
        userArr.forEach(val => {
          if (correctArr.includes(val)) matches++;
        });
        correctCount += matches; 
        // Note: The total items in prompt is 16. Q17 and Q18 are distinct. 
        // My implementation grouped them under ID 17. 
        // So I add 'matches' directly to score (0, 1, or 2).
      } else {
        const uStr = (uAns as string).trim().toLowerCase();
        const cStr = (q.correctAnswer as string).trim().toLowerCase();
        
        if (q.id === 23) {
            // Special case for ambition/self-belief
            if (uStr === 'ambition' || uStr === 'self-belief') correctCount++;
        } else {
            if (uStr === cStr) correctCount++;
        }
      }
    });
    
    // Total questions logic check:
    // 11, 12, 13, 14, 15, 16 (6 questions)
    // 17, 18 (2 questions - handled by MULTI_SELECT logic adding up to 2)
    // 19, 20, 21 (3 questions)
    // 22, 23, 24, 25, 26 (5 questions)
    // Total = 6 + 2 + 3 + 5 = 16.
    
    const finalScore = (correctCount / 16) * 10;
    setScore(finalScore);
  }, [userAnswers]);

  useEffect(() => {
    if (phase === 'INTRO' || phase === 'RESULT') return;

    if (timeLeft <= 0) {
      handleTimeUp();
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [timeLeft, phase]);

  const handleTimeUp = () => {
    if (phase === 'READING') {
      // Switch to ANSWERING for same paragraph
      setPhase('ANSWERING');
      setTimeLeft(ANSWER_TIME);
    } else if (phase === 'ANSWERING') {
      // Move to next paragraph reading or Review
      const nextIdx = currentParaIndex + 1;
      if (nextIdx < paragraphs.length) {
        setCurrentParaIndex(nextIdx);
        setPhase('READING');
        setTimeLeft(paragraphs[nextIdx].readTimeSeconds);
      } else {
        setPhase('REVIEW');
        setTimeLeft(REVIEW_TIME);
      }
    } else if (phase === 'REVIEW') {
      calculateScore();
      setPhase('RESULT');
    }
  };

  const handleAnswer = (id: number, val: string | string[]) => {
    setUserAnswers(prev => ({
      ...prev,
      [id]: val
    }));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Render Logic
  const renderHeader = () => (
    <header className="fixed top-0 left-0 w-full bg-white shadow-md z-50 h-16 flex items-center justify-between px-6">
      <h1 className="font-bold text-xl text-gray-800">IELTS Reading: Salvador Dali</h1>
      {phase !== 'INTRO' && phase !== 'RESULT' && (
        <div className={`text-2xl font-mono font-bold ${timeLeft < 10 ? 'text-red-600 animate-pulse' : 'text-blue-600'}`}>
          {formatTime(timeLeft)}
        </div>
      )}
    </header>
  );

  if (phase === 'INTRO') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        {renderHeader()}
        <div className="bg-white p-8 rounded-lg shadow-xl max-w-lg w-full text-center">
          <h2 className="text-2xl font-bold mb-4">Practice Test Instructions</h2>
          <p className="mb-4 text-gray-600 text-left">
            This app simulates a rigorous reading drill.
          </p>
          <ul className="list-disc list-inside text-left text-sm text-gray-700 space-y-2 mb-6">
            <li>Passages are shown one by one.</li>
            <li>You will have <strong>1 - 1.5 minutes</strong> to read each paragraph.</li>
            <li>Then you will have <strong>1.2 minutes</strong> to answer questions alongside the paragraph.</li>
            <li>Finally, you will review the full text and all questions for <strong>2.5 minutes</strong>.</li>
            <li>Scoring is automatic.</li>
          </ul>
          <button 
            onClick={startApp}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded transition"
          >
            Start Test
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'RESULT') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        {renderHeader()}
        <div className="bg-white p-8 rounded-lg shadow-xl max-w-2xl w-full text-center flex flex-col max-h-screen">
          <h2 className="text-3xl font-bold mb-2 pt-4">Test Completed</h2>
          <div className="text-6xl font-black text-blue-600 my-6">
            {score.toFixed(1)} <span className="text-xl text-gray-400 font-normal">/ 10</span>
          </div>
          <p className="text-gray-600 mb-4">
            Review your answers below.
          </p>

          <div className="flex justify-center mb-6">
            <button
              onClick={resetTest}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded transition shadow"
            >
              Redo Test
            </button>
          </div>
          
          <div className="text-left flex-1 overflow-y-auto border-t pt-4 w-full">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-8">
               <QuestionList 
                 questions={questions} 
                 answers={userAnswers} 
                 onAnswer={() => {}} 
                 column={QuestionColumn.LEFT} 
                 showFeedback 
               />
               <QuestionList 
                 questions={questions} 
                 answers={userAnswers} 
                 onAnswer={() => {}} 
                 column={QuestionColumn.RIGHT} 
                 showFeedback 
               />
             </div>
          </div>
        </div>
      </div>
    );
  }

  const currentParagraph = paragraphs[currentParaIndex];

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-10 px-4">
      {renderHeader()}

      {/* State Display for debugging/user info */}
      <div className="max-w-7xl mx-auto mb-4 flex justify-between items-center text-sm text-gray-500 uppercase tracking-wide">
        <span>Phase: {phase}</span>
        <span>Paragraph: {currentParaIndex + 1} / {paragraphs.length}</span>
      </div>

      <div className="max-w-full mx-auto h-[calc(100vh-160px)]">
        {phase === 'READING' && (
          <div className="h-full flex items-center justify-center max-w-3xl mx-auto">
            <div className="bg-white p-8 rounded-lg shadow-lg border-l-4 border-blue-500 overflow-y-auto max-h-full w-full">
              <h3 className="text-gray-400 text-sm font-bold mb-2">READING PHASE</h3>
              <p className="text-xl leading-relaxed text-gray-800 font-serif">
                {currentParagraph.content}
              </p>
            </div>
          </div>
        )}

        {phase === 'ANSWERING' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            {/* Column 1: Questions 11-18 */}
            <div className="bg-white p-6 rounded-lg shadow border overflow-y-auto">
               <h3 className="text-blue-600 font-bold mb-4 sticky top-0 bg-white pb-2 border-b">Questions 11-18</h3>
               <QuestionList 
                 questions={questions} 
                 answers={userAnswers} 
                 onAnswer={handleAnswer} 
                 column={QuestionColumn.LEFT} 
               />
            </div>

            {/* Column 2: Current Paragraph */}
            <div className="bg-yellow-50 p-6 rounded-lg shadow border border-yellow-200 overflow-y-auto">
               <h3 className="text-yellow-700 font-bold mb-4 sticky top-0 bg-yellow-50 pb-2 border-b">Paragraph {currentParagraph.id}</h3>
               <p className="text-lg leading-relaxed font-serif text-gray-800">
                  {currentParagraph.content}
               </p>
            </div>

            {/* Column 3: Questions 19-26 */}
            <div className="bg-white p-6 rounded-lg shadow border overflow-y-auto">
               <h3 className="text-blue-600 font-bold mb-4 sticky top-0 bg-white pb-2 border-b">Questions 19-26</h3>
               <QuestionList 
                 questions={questions} 
                 answers={userAnswers} 
                 onAnswer={handleAnswer} 
                 column={QuestionColumn.RIGHT} 
               />
            </div>
          </div>
        )}

        {phase === 'REVIEW' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
             {/* All Text */}
             <div className="bg-white p-6 rounded-lg shadow border overflow-y-auto">
                <h3 className="text-gray-700 font-bold mb-4 sticky top-0 bg-white pb-2 border-b">Full Text</h3>
                <div className="space-y-6 font-serif text-gray-800">
                  {paragraphs.map(p => (
                    <p key={p.id}>
                      <span className="font-sans text-xs text-gray-400 font-bold mr-2">[{p.id}]</span>
                      {p.content}
                    </p>
                  ))}
                </div>
             </div>

             {/* All Questions */}
             <div className="bg-white p-6 rounded-lg shadow border overflow-y-auto">
               <h3 className="text-blue-600 font-bold mb-4 sticky top-0 bg-white pb-2 border-b">Final Check</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-bold text-gray-500 mb-2">Q11-18</h4>
                    <QuestionList 
                      questions={questions} 
                      answers={userAnswers} 
                      onAnswer={handleAnswer} 
                      column={QuestionColumn.LEFT} 
                    />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-500 mb-2">Q19-26</h4>
                    <QuestionList 
                      questions={questions} 
                      answers={userAnswers} 
                      onAnswer={handleAnswer} 
                      column={QuestionColumn.RIGHT} 
                    />
                  </div>
               </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;