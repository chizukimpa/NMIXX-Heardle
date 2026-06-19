import React, { useState, useEffect, useRef } from 'react';
import songsData from './songs.json';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlay, faPause, faShareNodes, faChartSimple, faXmark, faCalendarDays, faChevronLeft, faChevronRight, faCheck } from '@fortawesome/free-solid-svg-icons';

const GAME_EPOCH = new Date('2020-01-01T00:00:00').getTime();

const GAME_PLAYLIST = [
  42, 15, 3, 58, 27, 12, 8, 33, 41, 19, 50, 4, 38, 22, 14, 55, 9, 31, 
  47, 2, 29, 44, 18, 5, 23, 51, 11, 36, 1, 48, 25, 17, 39, 56, 10, 32, 
  21, 45, 16, 53, 7, 34, 49, 28, 40, 13, 54, 30, 26, 46, 6, 24, 35, 52, 
  20, 37, 43, 57
];

const getDailyData = (dateStr) => {
  if (!dateStr) return null; 

  const [y, m, d] = dateStr.split('-');
  const targetDate = new Date(`${y}-${m}-${d}T00:00:00`).getTime();
  
  const diffTime = targetDate - GAME_EPOCH;
  const daysElapsed = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  const listIndex = daysElapsed % GAME_PLAYLIST.length;
  const targetId = GAME_PLAYLIST[listIndex];
  
  const targetSong = songsData.find(song => song.id === targetId) || songsData[0];
  const seed = parseInt(y) * 10000 + parseInt(m) * 100 + parseInt(d);

  return { targetSong, seed, dateStr };
};

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const SLICE_TIME = 2.5; 

function App() {
  const todayStr = getTodayStr();
  
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [dailyData, setDailyData] = useState(null);
  const [guesses, setGuesses] = useState([]);
  const [gameStatus, setGameStatus] = useState('playing'); 
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingSliceIndex, setPlayingSliceIndex] = useState(null);
  const [sliceTimestamps, setSliceTimestamps] = useState([]); 
  
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showStats, setShowStats] = useState(false);
  
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarViewDate, setCalendarViewDate] = useState(new Date()); 
  
  const [stats, setStats] = useState({ games: 0, wins: 0, streak: 0, maxStreak: 0, dist: {1:0, 2:0, 3:0, 4:0, 5:0} });
  const [timeLeft, setTimeLeft] = useState('');
  
  // --- ESTADO PARA O BOTÃO COMPARTILHAR ---
  const [isCopied, setIsCopied] = useState(false);

  const audioRef = useRef(null);
  const timeoutRef = useRef(null);
  const fadeIntervalRef = useRef(null);

  const stopAudioAndReset = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.volume = 1; 
    }
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    setIsPlaying(false);
    setPlayingSliceIndex(null);
  };

  useEffect(() => {
    const data = getDailyData(selectedDate);
    if (!data) return; 

    setDailyData(data);
    setSliceTimestamps([]); 

    const savedStats = JSON.parse(localStorage.getItem('nmixxStats')) || { games: 0, wins: 0, streak: 0, maxStreak: 0, dist: {1:0, 2:0, 3:0, 4:0, 5:0} };
    setStats(savedStats);

    const savedState = JSON.parse(localStorage.getItem(`nmixxSave_${selectedDate}`));
    if (savedState) {
      setGuesses(savedState.guesses);
      setGameStatus(savedState.status);
      if (savedState.status !== 'playing') {
        setShowStats(true);
      }
    } else {
      setGuesses([]);
      setGameStatus('playing');
      setShowStats(false);
    }
    
    stopAudioAndReset();
  }, [selectedDate]);

  useEffect(() => {
    if (dailyData) {
      localStorage.setItem(`nmixxSave_${selectedDate}`, JSON.stringify({
        guesses, status: gameStatus
      }));
    }
  }, [guesses, gameStatus, selectedDate, dailyData]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const diff = tomorrow - now;
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / 1000 / 60) % 60);
      const s = Math.floor((diff / 1000) % 60);
      setTimeLeft(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAudioLoad = (e) => {
    const duration = e.target.duration;
    if (!dailyData || duration < 10) return; 

    const { targetSong, seed } = dailyData;
    const { chorusStart, chorusEnd } = targetSong;
    let localSeed = seed;

    const random = () => {
      let x = Math.sin(localSeed++) * 10000;
      return x - Math.floor(x);
    };

    const newTimestamps = [];
    for (let i = 0; i < 5; i++) {
      const validBefore = chorusStart - SLICE_TIME;
      const validAfter = duration - chorusEnd - SLICE_TIME;

      let pickBefore = validBefore > 0;
      if (validBefore > 0 && validAfter > 0) pickBefore = random() > 0.5; 

      let startT = 0;
      if (pickBefore) {
        startT = random() * validBefore; 
      } else if (validAfter > 0) {
        startT = chorusEnd + (random() * validAfter); 
      } else {
        startT = random() * Math.max(0, duration - SLICE_TIME); 
      }
      newTimestamps.push(startT);
    }
    setSliceTimestamps(newTimestamps);
  };

  if (!dailyData) return <div className="flex h-screen items-center justify-center text-white">Carregando...</div>;

  const { targetSong } = dailyData;
  const maxAttempts = 5; 
  const currentAttempt = guesses.length;
  const unlockedCount = gameStatus === 'playing' ? Math.min(currentAttempt + 1, maxAttempts) : maxAttempts;

  const playChorusWithFade = () => {
    if (!audioRef.current || !dailyData) return;
    
    if (isPlaying && playingSliceIndex === 'full') {
      stopAudioAndReset();
      return;
    }

    stopAudioAndReset(); 
    
    audioRef.current.currentTime = targetSong.chorusStart;
    audioRef.current.volume = 0; 

    audioRef.current.play().then(() => {
      setIsPlaying(true);
      setPlayingSliceIndex('full');
      
      let vol = 0;
      fadeIntervalRef.current = setInterval(() => {
        vol += 0.1;
        if (vol >= 1) {
          vol = 1;
          clearInterval(fadeIntervalRef.current);
        }
        if (audioRef.current) audioRef.current.volume = vol;
      }, 100);
      
      const fullDuration = targetSong.chorusEnd - targetSong.chorusStart;
      const FADE_OUT_SECS = 2; 
      const playTimeBeforeFade = Math.max(0, fullDuration - FADE_OUT_SECS);
      
      timeoutRef.current = setTimeout(() => {
        let volOut = 1;
        fadeIntervalRef.current = setInterval(() => {
          volOut -= 0.05; 
          if (volOut <= 0.05) {
            clearInterval(fadeIntervalRef.current);
            stopAudioAndReset(); 
          } else {
            if (audioRef.current) audioRef.current.volume = volOut;
          }
        }, 100);
      }, playTimeBeforeFade * 1000);

    }).catch(e => {
      console.log("O navegador bloqueou o autoplay:", e);
      stopAudioAndReset();
    });
  };

  const playSlice = (sliceIndex) => {
    if (!audioRef.current || sliceTimestamps.length === 0) return;
    
    if (isPlaying && playingSliceIndex === sliceIndex) {
      stopAudioAndReset();
      return;
    }

    stopAudioAndReset(); 
    audioRef.current.volume = 1; 

    const startTime = sliceTimestamps[sliceIndex];
    audioRef.current.currentTime = startTime;
    
    audioRef.current.play().then(() => {
      setIsPlaying(true);
      setPlayingSliceIndex(sliceIndex);

      timeoutRef.current = setTimeout(() => {
        stopAudioAndReset();
      }, SLICE_TIME * 1000); 
    }).catch(e => console.error(e));
  };

  const handleGuess = () => {
    if (!searchInput || gameStatus !== 'playing') return;

    const newGuesses = [...guesses, searchInput];
    setGuesses(newGuesses);
    const isCorrect = searchInput.toLowerCase() === targetSong.title.toLowerCase();

    let newStatus = 'playing';
    if (isCorrect) newStatus = 'won';
    else if (newGuesses.length >= maxAttempts) newStatus = 'lost';

    if (newStatus !== 'playing') {
      setGameStatus(newStatus);
      
      if (selectedDate === todayStr) {
        const updatedStats = { ...stats };
        updatedStats.games += 1;
        if (newStatus === 'won') {
          updatedStats.wins += 1;
          updatedStats.streak += 1;
          if (updatedStats.streak > updatedStats.maxStreak) updatedStats.maxStreak = updatedStats.streak;
          updatedStats.dist[newGuesses.length] = (updatedStats.dist[newGuesses.length] || 0) + 1;
        } else {
          updatedStats.streak = 0;
        }
        setStats(updatedStats);
        localStorage.setItem('nmixxStats', JSON.stringify(updatedStats));
      }
      
      setTimeout(() => {
        setShowStats(true);
        playChorusWithFade(); 
      }, 1500);
    }

    setSearchInput('');
    setSuggestions([]);
    stopAudioAndReset();
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    if (value.trim().length > 0) {
      const filtered = songsData.filter(s => s.title.toLowerCase().includes(value.toLowerCase()));
      setSuggestions(filtered);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // --- FUNÇÃO DE COPIAR PARA A ÁREA DE TRANSFERÊNCIA ---
  const handleShare = () => {
    const dateParts = selectedDate.split('-');
    const formattedDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
    
    let emojiString = '';
    if (gameStatus === 'lost') {
      emojiString = '🟥'.repeat(maxAttempts);
    } else if (gameStatus === 'won') {
      const attempts = guesses.length;
      for (let i = 0; i < maxAttempts; i++) {
        if (i < attempts - 1) emojiString += '🟥';
        else if (i === attempts - 1) emojiString += '🟩';
        else emojiString += '⬜'; 
      }
    }

    // ALTERE O LINK ABAIXO PARA O SEU LINK DA VERCEL DEPOIS
    const shareText = `NMIXX Heardle - ${formattedDate}\n🔊 ${emojiString}\n\nJogue em: https://nmixx-heardle.vercel.app`;

    navigator.clipboard.writeText(shareText).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }).catch(err => console.error("Erro ao copiar: ", err));
  };

  const renderCalendarDays = () => {
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const today = new Date();
    
    const todayLimit = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const days = [];
    const weekDays = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

    weekDays.forEach((day, i) => {
      days.push(<div key={`wd-${i}`} className="text-center text-xs font-bold text-gray-500 py-1">{day}</div>);
    });

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-8"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const currentDate = new Date(year, month, d);
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isFuture = currentDate > todayLimit;
      const isSelected = dateStr === selectedDate;
      const isToday = dateStr === todayStr;

      days.push(
        <button
          key={d}
          disabled={isFuture}
          onClick={() => {
            setSelectedDate(dateStr);
            setShowCalendar(false);
          }}
          className={`h-8 w-8 mx-auto flex items-center justify-center rounded-full text-sm transition-all
            ${isFuture ? 'text-gray-700 cursor-not-allowed opacity-50' : 'hover:bg-pink-600 hover:text-white cursor-pointer text-gray-300'}
            ${isToday && !isSelected ? 'border border-pink-500' : ''}
            ${isSelected ? 'bg-pink-500 text-white font-bold shadow-[0_0_10px_rgba(219,39,119,0.8)] hover:bg-pink-400' : ''}
          `}
        >
          {d}
        </button>
      );
    }
    return days;
  };

  const changeMonth = (offset) => {
    setCalendarViewDate(new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + offset, 1));
  };

  const openCalendar = () => {
    const [y, m, d] = selectedDate.split('-');
    setCalendarViewDate(new Date(y, m - 1, 1));
    setShowCalendar(!showCalendar);
  };

  return (
    <div className="flex flex-col min-h-screen items-center py-4 font-sans w-full max-w-xl mx-auto px-4 relative">
      <audio ref={audioRef} src={`/mp3/${targetSong.filename}`} preload="auto" onLoadedMetadata={handleAudioLoad} />

      <header className="mb-6 w-full flex justify-between items-center border-b border-gray-700 pb-4 relative z-10">
        <FontAwesomeIcon 
          icon={faCalendarDays} 
          className={`text-xl cursor-pointer transition-colors ${selectedDate !== todayStr ? 'text-pink-500' : 'text-gray-400 hover:text-white'}`}
          onClick={openCalendar}
        />
        
        <div className="flex items-center justify-center gap-3">
          <img 
            src="/NMIXX_logo.svg" 
            alt="NMIXX Logo" 
            className="h-6 sm:h-7 w-auto filter brightness-0 invert opacity-90 drop-shadow-[0_0_8px_rgba(219,39,119,0.8)]" 
          />
          <h1 className="text-3xl font-black text-pink-500 tracking-tighter uppercase mt-1">
            Heardle
          </h1>
        </div>

        <FontAwesomeIcon 
          icon={faChartSimple} 
          className="text-xl text-gray-400 cursor-pointer hover:text-white transition-colors" 
          onClick={() => setShowStats(true)} 
        />

        {showCalendar && (
          <div className="absolute top-14 left-0 w-80 bg-[#1e1e1e]/95 backdrop-blur-md p-5 rounded-xl border border-gray-700 shadow-[0_10px_40px_rgba(0,0,0,0.8)] z-30 transition-all">
            <div className="flex items-center justify-between mb-4 border-b border-gray-700 pb-3">
              <label className="text-xs font-black text-pink-500 uppercase tracking-wider">
                Modo Arquivo
              </label>
              <FontAwesomeIcon icon={faXmark} className="text-gray-400 cursor-pointer hover:text-white text-lg" onClick={() => setShowCalendar(false)} />
            </div>
            
            <div className="flex justify-between items-center mb-4 px-2">
              <button onClick={() => changeMonth(-1)} className="text-gray-400 hover:text-pink-500 p-1">
                <FontAwesomeIcon icon={faChevronLeft} />
              </button>
              <span className="text-white font-bold uppercase text-sm">
                {calendarViewDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
              </span>
              <button 
                onClick={() => changeMonth(1)} 
                disabled={calendarViewDate.getFullYear() === new Date().getFullYear() && calendarViewDate.getMonth() === new Date().getMonth()}
                className="text-gray-400 hover:text-pink-500 p-1 disabled:opacity-30 disabled:hover:text-gray-400 disabled:cursor-not-allowed"
              >
                <FontAwesomeIcon icon={faChevronRight} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-y-2 mb-6">
              {renderCalendarDays()}
            </div>
            
            {selectedDate !== todayStr && (
              <button 
                onClick={() => { setSelectedDate(todayStr); setShowCalendar(false); }}
                className="w-full bg-transparent border border-pink-600 text-pink-500 hover:bg-pink-600 hover:text-white text-xs font-bold py-2.5 rounded-lg uppercase tracking-wide transition-colors"
              >
                Voltar para Hoje
              </button>
            )}
          </div>
        )}
      </header>

      {selectedDate !== todayStr && (
        <div className="w-full bg-pink-900/30 border border-pink-800 text-pink-300 text-xs font-bold text-center p-2.5 rounded-md mb-4 uppercase tracking-wider">
          Jogando Arquivo: {selectedDate.split('-').reverse().join('/')}
        </div>
      )}

      <div className="w-full flex flex-col gap-2 mb-6">
        {[...Array(maxAttempts)].map((_, i) => {
          const guess = guesses[i];
          let bg = "bg-gray-800"; let border = "border-gray-700"; let text = "text-gray-300";
          
          if (guess) {
            if (guess.toLowerCase() === targetSong.title.toLowerCase()) {
              bg = "bg-green-600"; border = "border-green-500"; text = "text-white";
            } else {
              bg = "bg-red-900/50"; border = "border-red-800"; text = "text-red-300";
            }
          } else if (i === currentAttempt && gameStatus === 'playing') {
            border = "border-pink-500";
          }

          return (
            <div key={i} className={`w-full h-10 border ${border} ${bg} rounded flex items-center px-4 font-bold text-sm ${text} transition-colors`}>
              {guess || ""}
            </div>
          );
        })}
      </div>

      <div className="w-full mb-6">
        <p className="text-xs text-gray-400 mb-2 font-mono uppercase flex justify-between">
          <span>Fragmentos da Música</span>
          {sliceTimestamps.length === 0 && <span className="text-pink-500 animate-pulse">Carregando áudio...</span>}
        </p>
        <div className="flex gap-1 h-14 bg-gray-800 p-1 rounded-md border border-gray-700">
          {[0, 1, 2, 3, 4].map((sliceIndex) => {
            const isUnlocked = sliceIndex < unlockedCount;
            const isPlayingThis = playingSliceIndex === sliceIndex;
            const isReady = sliceTimestamps.length > 0;
            
            return (
              <button 
                key={sliceIndex}
                disabled={!isUnlocked || !isReady}
                onClick={() => playSlice(sliceIndex)}
                className={`flex-1 rounded transition-all flex items-center justify-center
                  ${(!isUnlocked || !isReady) ? 'bg-gray-900 cursor-not-allowed opacity-40' : 'hover:brightness-110 cursor-pointer'}
                  ${isUnlocked && !isPlayingThis && isReady ? 'bg-gray-600' : ''}
                  ${isPlayingThis ? 'bg-pink-500 shadow-[0_0_10px_rgba(219,39,119,0.8)]' : ''}
                `}
              >
                {isUnlocked && isReady && <FontAwesomeIcon icon={isPlayingThis ? faPause : faPlay} className="text-white text-xs opacity-70" />}
              </button>
            );
          })}
        </div>
      </div>

      {gameStatus !== 'playing' && (
        <div className="mb-6 flex flex-col items-center gap-3 w-full border-t border-gray-700 pt-6">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Ouvir Música Completa</p>
          <div className="flex gap-3 w-full">
            <button className="flex-1 bg-[#1DB954] text-white py-3 rounded font-bold text-sm hover:brightness-110 transition-all text-center cursor-pointer">
               Spotify
            </button>
            <button className="flex-1 bg-red-600 text-white py-3 rounded font-bold text-sm hover:brightness-110 transition-all text-center cursor-pointer">
               YouTube
            </button>
          </div>
          
          <button onClick={playChorusWithFade} className="mt-4 flex items-center gap-2 text-pink-400 hover:text-pink-300 font-bold transition-colors border border-pink-700 p-3 rounded-md bg-pink-900/20 w-full justify-center">
            <FontAwesomeIcon icon={playingSliceIndex === 'full' ? faPause : faPlay} />
            {playingSliceIndex === 'full' ? 'Pausar' : 'Ouvir Novamente'}
          </button>
        </div>
      )}

      {gameStatus === 'playing' && (
        <div className="w-full relative mt-auto">
          <input 
            type="text" 
            value={searchInput}
            onChange={handleSearchChange}
            placeholder="Digite o nome da música..." 
            className="w-full bg-gray-800 border border-gray-600 rounded py-3 px-4 text-white focus:outline-none focus:border-pink-500"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute bottom-full mb-1 w-full bg-gray-800 border border-gray-600 rounded max-h-48 overflow-y-auto shadow-2xl z-20">
              {suggestions.map(s => (
                <li key={s.id} onClick={() => { setSearchInput(s.title); setShowSuggestions(false); }} className="px-4 py-3 hover:bg-pink-600 cursor-pointer border-b border-gray-700 last:border-0 text-sm">
                  {s.title}
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2 mt-3">
            <button 
               onClick={() => { setSearchInput('Pular'); handleGuess(); }}
               className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded transition-colors uppercase text-sm"
            > Pular </button>
            <button 
              onClick={handleGuess}
              disabled={!searchInput || searchInput === 'Pular'}
              className="flex-2 w-2/3 bg-pink-600 hover:bg-pink-700 text-white font-bold py-3 rounded transition-colors uppercase text-sm disabled:opacity-50"
            > Chutar </button>
          </div>
        </div>
      )}

      {showStats && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-[#2A2A2A] w-full max-w-md rounded-lg shadow-2xl border border-gray-700 text-white p-6 relative">
            <button onClick={() => { setShowStats(false); stopAudioAndReset(); }} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <FontAwesomeIcon icon={faXmark} className="text-xl" />
            </button>

            <h2 className="text-center font-black text-2xl mb-6 tracking-wide text-gray-100">
              {gameStatus === 'won' ? 'VOCÊ ACERTOU! 🎉' : gameStatus === 'lost' ? 'FIM DE JOGO ❌' : 'ESTATÍSTICAS'}
            </h2>
            
            {gameStatus === 'lost' && (
              <p className="text-center text-pink-400 font-bold mb-6 mt--2 uppercase text-sm">A música era: {targetSong.title}</p>
            )}

            <div className="flex justify-around text-center mb-8">
              <div><div className="text-3xl font-bold">{stats.games}</div><div className="text-xs text-gray-400 mt-1">jogos</div></div>
              <div><div className="text-3xl font-bold">{stats.games > 0 ? Math.round((stats.wins/stats.games)*100) : 0}%</div><div className="text-xs text-gray-400 mt-1">de vitórias</div></div>
              <div><div className="text-3xl font-bold">{stats.streak}</div><div className="text-xs text-gray-400 mt-1">sequência</div></div>
            </div>

            <h3 className="uppercase text-sm font-bold text-gray-300 mb-3 tracking-wide">Distribuição de Tentativas</h3>
            <div className="flex flex-col gap-1 mb-8">
              {[1, 2, 3, 4, 5].map(num => {
                const count = stats.dist[num] || 0;
                const maxDist = Math.max(...Object.values(stats.dist), 1);
                const percent = Math.max((count / maxDist) * 100, 5); 
                const isTodayWin = gameStatus === 'won' && guesses.length === num;

                return (
                  <div key={num} className="flex items-center text-sm font-mono">
                    <span className="w-4">{num}</span>
                    <div className="flex-1 ml-2 bg-gray-800 h-6">
                      <div className={`${isTodayWin ? 'bg-pink-500' : 'bg-gray-500'} h-full flex justify-end items-center px-2 font-bold text-xs`} style={{ width: `${percent}%` }}>
                        {count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-gray-700 pt-6">
              <div className="text-center w-1/2 border-r border-gray-700 pr-2">
                <div className="text-xs text-gray-400 uppercase">Próxima música em</div>
                <div className="text-3xl font-mono mt-1 font-bold">{timeLeft}</div>
              </div>
              <div className="w-1/2 pl-4">
                <button 
                  onClick={handleShare}
                  className={`w-full text-white font-bold py-3 rounded-md transition-colors uppercase text-sm flex items-center justify-center gap-2
                    ${isCopied ? 'bg-green-600 hover:bg-green-500' : 'bg-pink-600 hover:bg-pink-500'}
                  `}
                >
                  <FontAwesomeIcon icon={isCopied ? faCheck : faShareNodes} /> 
                  {isCopied ? 'Copiado!' : 'Compartilhar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;