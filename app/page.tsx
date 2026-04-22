'use client';

import React, { useState, useEffect } from 'react';
import { useTetris } from './hooks/useTetris';
import { COLS, ROWS } from '@/lib/tetris';

// 최신 배포된 구글 앱스 스크립트 웹 앱 URL
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxMNByxpNKQHbxxl39zVh1Wo1N1mwEnf0uV9ugyR7MbtAroILHzbxU6aAtKagTxeJk-/exec";

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * 서버에서 넘어온 랭킹 시간 데이터를 보정하는 함수
 */
const formatRankingTime = (timeValue: any) => {
  const str = String(timeValue);
  // 만약 1899-12-29T15:54:08.000Z 같은 형식이면 시간 부분만 추출 (UTC 고려)
  if (str.includes('T')) {
    try {
      const date = new Date(str);
      const mins = date.getUTCMinutes();
      const secs = date.getUTCSeconds();
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } catch (e) {
      return str;
    }
  }
  return str;
};

export default function TetrisGame() {
  const {
    board,
    activePiece,
    nextPiece,
    score,
    linesCleared,
    isPaused,
    setIsPaused,
    setIsGameOver,
    gameTime,
    userName,
    setUserName,
    status,
    setStatus,
    resetGame,
    hardDrop
  } = useTetris();

  const [rankings, setRankings] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  // 게임 종료 시 구글 시트 연동
  useEffect(() => {
    if (status === 'GAMEOVER' && APPS_SCRIPT_URL) {
      const syncData = async () => {
        setIsSyncing(true);
        try {
          // 1. 현재 기록 저장
          await fetch(`${APPS_SCRIPT_URL}?action=save&name=${encodeURIComponent(userName)}&finishtime=${encodeURIComponent(formatTime(gameTime))}`, {
            method: 'GET',
            mode: 'no-cors'
          });

          // 2. 상위 랭킹 조회
          setTimeout(async () => {
            try {
              const res = await fetch(`${APPS_SCRIPT_URL}?action=getTop3`);
              const result = await res.json();
              if (result.status === 'success') {
                setRankings(result.data);
              }
            } catch (e) {
              console.error("Ranking fetch failed", e);
            } finally {
              setIsSyncing(false);
            }
          }, 1200);
        } catch (error) {
          console.error("Sync failed", error);
          setIsSyncing(false);
        }
      };
      syncData();
    }
  }, [status, userName, gameTime]);

  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);
    if (activePiece) {
      activePiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            const boardY = activePiece.pos.y + y;
            const boardX = activePiece.pos.x + x;
            if (boardY >= 0 && boardY < ROWS && boardX >= 0 && boardX < COLS) {
              displayBoard[boardY][boardX] = activePiece.type;
            }
          }
        });
      });
    }
    return displayBoard;
  };

  if (status === 'IDLE') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-[#050505]">
        <div className="glass-panel p-10 w-full max-w-md flex flex-col items-center gap-8 animate-fadeIn text-center">
          <h1 className="text-6xl font-black neon-text text-neon-blue tracking-tighter shadow-blue">TETRIS</h1>
          <div className="w-full flex flex-col gap-4 text-left">
            <label className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold ml-1">사용자 이름</label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="이름을 입력하세요..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-neon-blue/50 transition-all font-semibold text-lg"
            />
          </div>
          <button
            onClick={() => userName && resetGame()}
            disabled={!userName}
            className={`w-full py-5 rounded-2xl font-black text-xl uppercase tracking-widest transition-all ${userName
              ? 'bg-neon-blue text-black hover:scale-[1.02] active:scale-95 shadow-neon'
              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50'
              }`}
          >
            게임 시작
          </button>
          <footer className="mt-8 flex flex-col items-center gap-3 text-zinc-500 text-xs font-medium">
            <div className="w-12 h-px bg-white/10"></div>
            <p className="tracking-[0.2em]">AI코딩을 활용한 창의적 앱 개발</p>
            <p className="opacity-70">정치외교학과 | 서해승</p>
          </footer>
        </div>
      </div>
    );
  }

  if (status === 'GAMEOVER') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-[#050505]">
        <div className="glass-panel p-10 w-full max-w-md flex flex-col items-center gap-8 animate-fadeIn text-center">
          <h1 className="text-5xl font-black neon-text text-neon-red tracking-tight uppercase">게임 종료</h1>
          <div className="w-full">
            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
              <p className="text-zinc-500 text-[10px] uppercase tracking-widest mb-1 font-bold">완료 시간</p>
              <p className="text-2xl font-black text-white">{formatTime(gameTime)}</p>
            </div>
          </div>

          <div className="w-full bg-white/5 rounded-3xl p-6 flex flex-col gap-5 border border-white/5">
            <h2 className="text-lg font-black text-neon-blue uppercase tracking-[0.2em] mb-1">Top 3 Rankings</h2>
            {isSyncing ? (
              <div className="py-6 text-zinc-500 text-sm animate-pulse font-medium">실시간 랭킹 업데이트 중...</div>
            ) : rankings.length > 0 ? (
              <div className="flex flex-col gap-3">
                {rankings.map((rank, index) => (
                  <div key={index} className="flex items-center justify-between bg-white/5 p-4 rounded-xl border border-white/5 transition-all hover:bg-white/10">
                    <div className="flex items-center gap-4">
                      <span className={`w-7 h-7 flex items-center justify-center rounded-full text-[11px] font-black ${index === 0 ? 'bg-yellow-500 text-black shadow-[0_0_10px_rgba(234,179,8,0.4)]' :
                        index === 1 ? 'bg-zinc-300 text-black' :
                          'bg-orange-600 text-white'
                        }`}>
                        {index + 1}
                      </span>
                      <span className="font-bold text-white tracking-tight">{rank.name}</span>
                    </div>
                    <span className="text-neon-cyan font-mono font-bold tracking-tighter">
                      {formatRankingTime(rank.finishtime)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-zinc-600 text-xs font-medium border border-dashed border-white/10 rounded-2xl">
                기록을 불러올 수 없거나 연결되지 않았습니다.
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 w-full">
            <button
              onClick={() => resetGame()}
              className="w-full py-5 bg-neon-blue text-black rounded-2xl font-black text-xl uppercase tracking-widest hover:scale-[1.02] active:scale-95 shadow-neon transition-all"
            >
              재도전
            </button>
            <button
              onClick={() => setStatus('IDLE')}
              className="w-full py-5 bg-white/5 text-white border border-white/10 rounded-2xl font-black text-xl uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all"
            >
              처음으로
            </button>
          </div>
        </div>
      </div>
    );
  }

  const combinedBoard = renderBoard();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-[#020202]">
      <div className="flex flex-col lg:flex-row gap-10 items-start animate-fadeIn">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-neon-blue to-neon-purple rounded-2xl blur-lg opacity-10 group-hover:opacity-30 transition-all duration-1000"></div>
          <div className="relative glass-panel p-2 shadow-2xl overflow-hidden border-white/10">
            <div
              className="grid gap-px bg-white/5"
              style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, width: '320px', height: '640px' }}
            >
              {combinedBoard.map((row, y) => row.map((cell, x) => (
                <div key={`${x}-${y}`} className={`w-full h-full ${cell ? `shape-${cell}` : 'bg-[#050505]'}`} />
              )))}
            </div>
            {isPaused && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-10 transition-all">
                <h2 className="text-5xl font-black text-white tracking-widest neon-text mb-8">PAUSED</h2>
                <button onClick={() => setIsPaused(false)} className="bg-neon-blue text-black px-10 py-4 rounded-2xl font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-neon">RESUME</button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6 w-72">
          <div className="glass-panel p-6 flex flex-col items-center border-white/10">
            <h3 className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-black self-start mb-4">NEXT PIECE</h3>
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(4, 25px)` }}>
              {Array.from({ length: 4 }).map((_, y) => Array.from({ length: 4 }).map((_, x) => (
                <div key={`${x}-${y}`} className={`w-6 h-6 rounded-sm ${nextPiece.shape[y]?.[x] ? `shape-${nextPiece.type}` : 'bg-white/5 border border-white-[2px]'}`} />
              )))}
            </div>
          </div>

          <div className="glass-panel p-7 flex flex-col gap-6 flex-grow border-white/10">
            <div>
              <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">PLAYER</p>
              <p className="text-white font-black text-xl truncate tracking-tight">{userName}</p>
            </div>

            <div>
              <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">PROGRESS</p>
              <div className="w-full bg-white/5 h-2.5 rounded-full mt-2 overflow-hidden border border-white/5">
                <div className="bg-neon-purple h-full shadow-[0_0_15px_#bc13fe] transition-all duration-700" style={{ width: `${(linesCleared / 3) * 100}%` }} />
              </div>
              <p className="text-[9px] text-zinc-500 mt-2 text-right font-bold tracking-widest">{linesCleared} / 3 LINES</p>
            </div>
            <div className="pt-5 mt-2 border-t border-white/10">
              <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-black mb-1">TIME</p>
              <p className="text-white font-mono text-2xl font-black">{formatTime(gameTime)}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setIsPaused(!isPaused)} className="py-4 glass-panel text-[10px] font-black text-white uppercase tracking-widest hover:bg-white/10 transition-all">{isPaused ? '재개' : '멈춤'}</button>
              <button onClick={() => resetGame()} className="py-4 glass-panel text-[10px] font-black text-neon-cyan uppercase tracking-widest hover:bg-neon-cyan/10 transition-all">다시 시작</button>
            </div>
            <button onClick={() => setStatus('IDLE')} className="py-4 glass-panel text-[10px] font-black text-neon-red uppercase tracking-widest hover:bg-neon-red/10 transition-all border-neon-red/20 shadow-red-sm">종료</button>
            <button onClick={hardDrop} className="py-4 bg-white/5 border border-white/10 rounded-2xl text-[9px] font-black text-white/30 uppercase tracking-[0.4em] hover:bg-white/10 active:scale-[0.98] transition-all">SPACE TO DROP</button>
          </div>
        </div>
      </div>
    </div>
  );
}
