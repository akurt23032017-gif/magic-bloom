import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BoardTile, TileType, ObstacleType, LevelConfig, UserStats, Pet, FloatingText, PreLevelBoosters } from '../types';
import { sounds } from '../audio';
import { ASSETS } from '../data/mockData';
import { getT } from '../i18n';
import { Sparkles, Star, Rocket, Bomb, RefreshCw, Wrench, Wand2, X, Trophy, Flame, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';

interface Match3GameProps {
  level: LevelConfig;
  stats: UserStats;
  pets: Pet[];
  preBoosters?: PreLevelBoosters;
  onCompleteLevel: (stars: number, score: number, rewards: { gems: number; coins: number; stars: number }) => void;
  onExit: () => void;
  onUpdateStats: (newStats: Partial<UserStats>) => void;
}

const GRID_SIZE = 8;
const BASIC_TILES: TileType[] = ['pink_flower', 'blue_crystal', 'green_seed', 'purple_magic'];

export const Match3Game: React.FC<Match3GameProps> = ({
  level,
  stats,
  pets,
  preBoosters = { extraMoves: false, startRocket: false, startBomb: false },
  onCompleteLevel,
  onExit,
  onUpdateStats,
}) => {
  const t = getT(stats.language);
  const activePet = pets.find((p) => p.id === stats.activePetId) || pets[0];

  // Game state
  const [board, setBoard] = useState<BoardTile[][]>([]);
  const [selectedTile, setSelectedTile] = useState<{ row: number; col: number } | null>(null);
  const [movesLeft, setMovesLeft] = useState<number>(level.moves + (preBoosters.extraMoves ? 3 : 0));
  const [flowersCollected, setFlowersCollected] = useState<number>(0);
  const [cratesDestroyed, setCratesDestroyed] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [activeBooster, setActiveBooster] = useState<'hammer' | 'wand' | null>(null);
  const [petEnergy, setPetEnergy] = useState<number>(0); // 0 to 100
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [hintTiles, setHintTiles] = useState<{ r1: number; c1: number; r2: number; c2: number } | null>(null);
  const [petBanner, setPetBanner] = useState<string | null>(null);

  const pointerStartRef = useRef<{ row: number; col: number; x: number; y: number } | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  // Add floating point effect
  const addFloatingText = (text: string, x: number, y: number, color: string = '#FFD700') => {
    const id = `float-${Date.now()}-${Math.random()}`;
    setFloatingTexts((prev) => [...prev, { id, text, x, y, color }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
    }, 1200);
  };

  // Find valid matches on the board
  const findMatches = (currentBoard: BoardTile[][]) => {
    const matches: { row: number; col: number }[] = [];
    const matchedSet = new Set<string>();

    // Horizontal check
    for (let r = 0; r < GRID_SIZE; r++) {
      let matchCount = 1;
      for (let c = 0; c < GRID_SIZE; c++) {
        const current = currentBoard[r][c];
        const next = c < GRID_SIZE - 1 ? currentBoard[r][c + 1] : null;

        if (next && current.type === next.type && !current.type.startsWith('special_')) {
          matchCount++;
        } else {
          if (matchCount >= 3) {
            for (let i = c - matchCount + 1; i <= c; i++) {
              const key = `${r}-${i}`;
              if (!matchedSet.has(key)) {
                matchedSet.add(key);
                matches.push({ row: r, col: i });
              }
            }
          }
          matchCount = 1;
        }
      }
    }

    // Vertical check
    for (let c = 0; c < GRID_SIZE; c++) {
      let matchCount = 1;
      for (let r = 0; r < GRID_SIZE; r++) {
        const current = currentBoard[r][c];
        const next = r < GRID_SIZE - 1 ? currentBoard[r + 1][c] : null;

        if (next && current.type === next.type && !current.type.startsWith('special_')) {
          matchCount++;
        } else {
          if (matchCount >= 3) {
            for (let i = r - matchCount + 1; i <= r; i++) {
              const key = `${i}-${c}`;
              if (!matchedSet.has(key)) {
                matchedSet.add(key);
                matches.push({ row: i, col: c });
              }
            }
          }
          matchCount = 1;
        }
      }
    }

    return matches;
  };

  // Find if there is any potential match on the board
  const findPossibleMove = useCallback((currentBoard: BoardTile[][]) => {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        // Try swap right
        if (c < GRID_SIZE - 1) {
          const testBoard = currentBoard.map((row) => row.map((tile) => ({ ...tile })));
          const temp = testBoard[r][c].type;
          testBoard[r][c].type = testBoard[r][c + 1].type;
          testBoard[r][c + 1].type = temp;
          if (findMatches(testBoard).length > 0) {
            return { r1: r, c1: c, r2: r, c2: c + 1 };
          }
        }
        // Try swap down
        if (r < GRID_SIZE - 1) {
          const testBoard = currentBoard.map((row) => row.map((tile) => ({ ...tile })));
          const temp = testBoard[r][c].type;
          testBoard[r][c].type = testBoard[r + 1][c].type;
          testBoard[r + 1][c].type = temp;
          if (findMatches(testBoard).length > 0) {
            return { r1: r, c1: c, r2: r + 1, c2: c };
          }
        }
      }
    }
    return null;
  }, []);

  // Reset Idle timer for Hints
  const resetIdleHint = useCallback(() => {
    setHintTiles(null);
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      if (board.length > 0 && !isProcessing && gameStatus === 'playing') {
        const hint = findPossibleMove(board);
        if (hint) {
          setHintTiles(hint);
        }
      }
    }, 4500);
  }, [board, isProcessing, gameStatus, findPossibleMove]);

  // Drop tiles down & generate new ones at top
  const dropAndFill = (currentBoard: BoardTile[][]) => {
    const newBoard = currentBoard.map((row) => row.map((t) => ({ ...t })));

    for (let c = 0; c < GRID_SIZE; c++) {
      let writeRow = GRID_SIZE - 1;
      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        if (!newBoard[r][c].isMatched) {
          if (writeRow !== r) {
            newBoard[writeRow][c] = {
              ...newBoard[r][c],
              row: writeRow,
              col: c,
            };
          }
          writeRow--;
        }
      }

      // Fill remaining top slots
      while (writeRow >= 0) {
        newBoard[writeRow][c] = {
          id: `tile-${writeRow}-${c}-${Date.now()}-${Math.random()}`,
          row: writeRow,
          col: c,
          type: BASIC_TILES[Math.floor(Math.random() * BASIC_TILES.length)],
          obstacle: null,
          obstacleHealth: 0,
          isNew: true,
        };
        writeRow--;
      }
    }

    return newBoard;
  };

  // Process matches and cascades
  const resolveBoard = useCallback(
    async (b: BoardTile[][], currentCombo: number = 1) => {
      const matches = findMatches(b);
      if (matches.length === 0) {
        setIsProcessing(false);
        setCombo(0);
        // Check if moves exist, otherwise auto-reshuffle
        const possible = findPossibleMove(b);
        if (!possible) {
          addFloatingText(t.resufflingBoard, 120, 140, '#ffdcc5');
          sounds.playBooster();
          setTimeout(() => {
            const reshuffled = b.map((row) =>
              row.map((tile) => ({
                ...tile,
                type: BASIC_TILES[Math.floor(Math.random() * BASIC_TILES.length)],
              }))
            );
            setBoard(reshuffled);
          }, 600);
        }
        return;
      }

      sounds.playMatch(currentCombo);
      setCombo(currentCombo);

      const nextBoard = b.map((row) => row.map((tile) => ({ ...tile })));
      let flowersGained = 0;
      let cratesSmashed = 0;

      // Handle obstacle damage adjacent to matches
      matches.forEach(({ row, col }) => {
        const tile = nextBoard[row][col];
        if (tile.type === 'pink_flower' || tile.type === 'purple_magic') {
          flowersGained++;
        }

        // Damage ice on this tile
        if (tile.obstacle === 'ice') {
          tile.obstacleHealth--;
          if (tile.obstacleHealth <= 0) {
            tile.obstacle = null;
          }
        }

        // Damage adjacent crates
        const adjacent = [
          { r: row - 1, c: col },
          { r: row + 1, c: col },
          { r: row, c: col - 1 },
          { r: row, c: col + 1 },
        ];

        adjacent.forEach(({ r, c }) => {
          if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
            const adjTile = nextBoard[r][c];
            if (adjTile.obstacle === 'crate') {
              adjTile.obstacleHealth--;
              if (adjTile.obstacleHealth <= 0) {
                adjTile.obstacle = null;
                cratesSmashed++;
              }
            }
          }
        });
      });

      // Special powerup creation: 4 -> Rocket, 5 in line -> Rainbow, 5 in T/L -> Bomb
      if (matches.length === 4) {
        const specialPos = matches[1];
        nextBoard[specialPos.row][specialPos.col] = {
          ...nextBoard[specialPos.row][specialPos.col],
          type: 'special_rocket',
        };
      } else if (matches.length === 5) {
        const specialPos = matches[2];
        nextBoard[specialPos.row][specialPos.col] = {
          ...nextBoard[specialPos.row][specialPos.col],
          type: 'special_bomb',
        };
      } else if (matches.length >= 6) {
        const specialPos = matches[2];
        nextBoard[specialPos.row][specialPos.col] = {
          ...nextBoard[specialPos.row][specialPos.col],
          type: 'special_rainbow',
        };
      }

      // Mark matched tiles for removal
      matches.forEach(({ row, col }) => {
        if (!nextBoard[row][col].type.startsWith('special_')) {
          nextBoard[row][col].isMatched = true;
        }
      });

      setBoard(nextBoard);

      // Score tally & Floating points
      const pointsGained = matches.length * 60 * currentCombo;
      setScore((prev) => prev + pointsGained);
      setFlowersCollected((prev) => prev + flowersGained);
      setCratesDestroyed((prev) => prev + cratesSmashed);
      setPetEnergy((prev) => Math.min(100, prev + 25));

      addFloatingText(
        `+${pointsGained}${currentCombo > 1 ? ` (x${currentCombo})` : ''}`,
        matches[0].col * 40 + 20,
        matches[0].row * 40 + 20,
        currentCombo > 1 ? '#7afac0' : '#FFD700'
      );

      // Drop and fill
      setTimeout(() => {
        const filledBoard = dropAndFill(nextBoard);
        setBoard(filledBoard);

        setTimeout(() => {
          resolveBoard(filledBoard, currentCombo + 1);
        }, 220);
      }, 200);
    },
    [findPossibleMove, t.resufflingBoard]
  );

  // Initialize board
  const initBoard = useCallback(() => {
    const newBoard: BoardTile[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: BoardTile[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const randType = BASIC_TILES[Math.floor(Math.random() * BASIC_TILES.length)];
        let obstacle: ObstacleType = null;
        let obstacleHealth = 0;

        if ((r < 2 && c >= 6) || (r === 1 && c === 6)) {
          obstacle = 'crate';
          obstacleHealth = 2;
        } else if (r === 0 && c === 3) {
          obstacle = 'ice';
          obstacleHealth = 1;
        }

        row.push({
          id: `tile-${r}-${c}-${Date.now()}-${Math.random()}`,
          row: r,
          col: c,
          type: randType,
          obstacle,
          obstacleHealth,
        });
      }
      newBoard.push(row);
    }

    // Apply Pre-Level Boosters
    if (preBoosters.startRocket) {
      newBoard[3][3].type = 'special_rocket';
    }
    if (preBoosters.startBomb) {
      newBoard[4][4].type = 'special_bomb';
    }

    setBoard(newBoard);
    setMovesLeft(level.moves + (preBoosters.extraMoves ? 3 : 0));
    setFlowersCollected(0);
    setCratesDestroyed(0);
    setScore(0);
    setPetEnergy(0);
    setGameStatus('playing');
  }, [level, preBoosters]);

  useEffect(() => {
    initBoard();
  }, [initBoard]);

  useEffect(() => {
    resetIdleHint();
  }, [resetIdleHint]);

  // Trigger special Rocket
  const triggerRocket = (r: number, c: number) => {
    sounds.playRocket();
    const nextBoard = board.map((row) => row.map((tile) => ({ ...tile })));
    let flowers = 0;
    let crates = 0;

    for (let i = 0; i < GRID_SIZE; i++) {
      const tRow = nextBoard[r][i];
      if (tRow.type === 'pink_flower' || tRow.type === 'purple_magic') flowers++;
      if (tRow.obstacle === 'crate') {
        tRow.obstacle = null;
        crates++;
      }
      tRow.isMatched = true;

      const tCol = nextBoard[i][c];
      if (tCol.type === 'pink_flower' || tCol.type === 'purple_magic') flowers++;
      if (tCol.obstacle === 'crate') {
        tCol.obstacle = null;
        crates++;
      }
      tCol.isMatched = true;
    }

    setFlowersCollected((prev) => prev + flowers);
    setCratesDestroyed((prev) => prev + crates);
    setScore((prev) => prev + 1200);
    addFloatingText('ROCKET BLAST! +1200', c * 40, r * 40, '#FF4500');

    setBoard(nextBoard);
    setTimeout(() => {
      const filled = dropAndFill(nextBoard);
      setBoard(filled);
      setTimeout(() => resolveBoard(filled, 1), 200);
    }, 200);
  };

  // Trigger special Bomb (3x3 blast)
  const triggerBomb = (r: number, c: number, radius: number = 1) => {
    sounds.playBomb();
    const nextBoard = board.map((row) => row.map((tile) => ({ ...tile })));
    let flowers = 0;
    let crates = 0;

    for (let i = Math.max(0, r - radius); i <= Math.min(GRID_SIZE - 1, r + radius); i++) {
      for (let j = Math.max(0, c - radius); j <= Math.min(GRID_SIZE - 1, c + radius); j++) {
        const tile = nextBoard[i][j];
        if (tile.type === 'pink_flower' || tile.type === 'purple_magic') flowers++;
        if (tile.obstacle === 'crate') {
          tile.obstacle = null;
          crates++;
        }
        tile.isMatched = true;
      }
    }

    setFlowersCollected((prev) => prev + flowers);
    setCratesDestroyed((prev) => prev + crates);
    const bonus = radius > 1 ? 3000 : 1500;
    setScore((prev) => prev + bonus);
    addFloatingText(radius > 1 ? t.comboBombBomb : 'BOMB BLAST! +1500', c * 40, r * 40, '#FFD700');

    setBoard(nextBoard);
    setTimeout(() => {
      const filled = dropAndFill(nextBoard);
      setBoard(filled);
      setTimeout(() => resolveBoard(filled, 1), 200);
    }, 200);
  };

  // Trigger special Rainbow
  const triggerRainbow = (targetType: TileType) => {
    sounds.playRainbow();
    const nextBoard = board.map((row) => row.map((tile) => ({ ...tile })));
    let count = 0;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (nextBoard[r][c].type === targetType || nextBoard[r][c].type === 'special_rainbow') {
          nextBoard[r][c].isMatched = true;
          count++;
        }
      }
    }

    setFlowersCollected((prev) => prev + (targetType.includes('flower') ? count : 0));
    setScore((prev) => prev + count * 150);
    addFloatingText(`RAINBOW PRISM! +${count * 150}`, 150, 150, '#d0bcff');

    setBoard(nextBoard);
    setTimeout(() => {
      const filled = dropAndFill(nextBoard);
      setBoard(filled);
      setTimeout(() => resolveBoard(filled, 1), 200);
    }, 200);
  };

  // Execute Swap & Powerup Combos
  const executeSwap = (r1: number, c1: number, r2: number, c2: number) => {
    if (isProcessing || gameStatus !== 'playing') return;
    sounds.playSwap();
    setIsProcessing(true);
    resetIdleHint();

    const nextBoard = board.map((row) => row.map((tile) => ({ ...tile })));
    const tileA = nextBoard[r1][c1];
    const tileB = nextBoard[r2][c2];

    // Check Special Combos
    const isSpecialA = tileA.type.startsWith('special_');
    const isSpecialB = tileB.type.startsWith('special_');

    if (isSpecialA && isSpecialB) {
      setMovesLeft((prev) => prev - 1);

      // Rainbow + Rainbow = Total Board Obliteration
      if (tileA.type === 'special_rainbow' && tileB.type === 'special_rainbow') {
        sounds.playRainbow();
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            nextBoard[r][c].isMatched = true;
          }
        }
        addFloatingText(t.comboRainbowRainbow, 100, 150, '#7afac0');
        setScore((prev) => prev + 5000);
      }
      // Rainbow + Rocket/Bomb = Transmutation
      else if (tileA.type === 'special_rainbow' || tileB.type === 'special_rainbow') {
        const specialType = tileA.type === 'special_rainbow' ? tileB.type : tileA.type;
        const targetColor = BASIC_TILES[Math.floor(Math.random() * BASIC_TILES.length)];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (nextBoard[r][c].type === targetColor) {
              nextBoard[r][c].type = specialType;
            }
          }
        }
        addFloatingText(t.comboRainbowSpecial, 120, 150, '#ffdcc5');
        sounds.playRainbow();
      }
      // Bomb + Bomb = 5x5 explosion
      else if (tileA.type === 'special_bomb' && tileB.type === 'special_bomb') {
        triggerBomb(r1, c1, 2);
        return;
      }
      // Rocket + Bomb = 3-row, 3-column cross
      else if (
        (tileA.type === 'special_rocket' && tileB.type === 'special_bomb') ||
        (tileA.type === 'special_bomb' && tileB.type === 'special_rocket')
      ) {
        sounds.playRocket();
        for (let offset = -1; offset <= 1; offset++) {
          const rowIdx = Math.min(GRID_SIZE - 1, Math.max(0, r1 + offset));
          const colIdx = Math.min(GRID_SIZE - 1, Math.max(0, c1 + offset));
          for (let i = 0; i < GRID_SIZE; i++) {
            nextBoard[rowIdx][i].isMatched = true;
            nextBoard[i][colIdx].isMatched = true;
          }
        }
        addFloatingText(t.comboRocketBomb, 120, 150, '#FF4500');
        setScore((prev) => prev + 3000);
      }
      // Rocket + Rocket = Full cross laser
      else if (tileA.type === 'special_rocket' && tileB.type === 'special_rocket') {
        triggerRocket(r1, c1);
        return;
      }

      setBoard(nextBoard);
      setTimeout(() => {
        const filled = dropAndFill(nextBoard);
        setBoard(filled);
        setTimeout(() => resolveBoard(filled, 1), 200);
      }, 200);
      return;
    }

    // Single Rainbow swap
    if (tileA.type === 'special_rainbow') {
      triggerRainbow(tileB.type);
      setMovesLeft((prev) => prev - 1);
      return;
    } else if (tileB.type === 'special_rainbow') {
      triggerRainbow(tileA.type);
      setMovesLeft((prev) => prev - 1);
      return;
    }

    // Normal swap
    const tempType = tileA.type;
    tileA.type = tileB.type;
    tileB.type = tempType;

    const matches = findMatches(nextBoard);
    if (matches.length > 0) {
      setBoard(nextBoard);
      setMovesLeft((prev) => prev - 1);
      resolveBoard(nextBoard, 1);
    } else {
      // Revert invalid swap
      setBoard(nextBoard);
      setTimeout(() => {
        sounds.playTap();
        const revertBoard = nextBoard.map((row) => row.map((tile) => ({ ...tile })));
        revertBoard[r1][c1].type = tileA.type;
        revertBoard[r2][c2].type = tileB.type;
        setBoard(revertBoard);
        setIsProcessing(false);
      }, 200);
    }
  };

  // Handle tile click
  const handleTileClick = (r: number, c: number) => {
    if (isProcessing || gameStatus !== 'playing') return;
    resetIdleHint();

    // Booster Actions
    if (activeBooster === 'hammer') {
      sounds.playBooster();
      const nextBoard = board.map((row) => row.map((tile) => ({ ...tile })));
      nextBoard[r][c].isMatched = true;
      if (nextBoard[r][c].obstacle) {
        nextBoard[r][c].obstacle = null;
        setCratesDestroyed((prev) => prev + 1);
      }
      setScore((prev) => prev + 300);
      addFloatingText('SMASH! +300', c * 40, r * 40, '#7afac0');
      setActiveBooster(null);
      onUpdateStats({
        boosters: { ...stats.boosters, hammer: Math.max(0, stats.boosters.hammer - 1) },
      });
      setBoard(nextBoard);
      setTimeout(() => {
        const filled = dropAndFill(nextBoard);
        setBoard(filled);
        setTimeout(() => resolveBoard(filled, 1), 200);
      }, 150);
      return;
    }

    if (activeBooster === 'wand') {
      sounds.playBooster();
      const targetType = board[r][c].type;
      setActiveBooster(null);
      onUpdateStats({
        boosters: { ...stats.boosters, wand: Math.max(0, stats.boosters.wand - 1) },
      });
      triggerRainbow(targetType);
      return;
    }

    // Clicked special powerup directly
    const clickedTile = board[r][c];
    if (clickedTile.type === 'special_rocket') {
      triggerRocket(r, c);
      setMovesLeft((prev) => prev - 1);
      return;
    }
    if (clickedTile.type === 'special_bomb') {
      triggerBomb(r, c);
      setMovesLeft((prev) => prev - 1);
      return;
    }
    if (clickedTile.type === 'special_rainbow') {
      triggerRainbow('pink_flower');
      setMovesLeft((prev) => prev - 1);
      return;
    }

    if (!selectedTile) {
      sounds.playTap();
      setSelectedTile({ row: r, col: c });
    } else {
      const isAdjacent =
        (Math.abs(selectedTile.row - r) === 1 && selectedTile.col === c) ||
        (Math.abs(selectedTile.col - c) === 1 && selectedTile.row === r);

      if (isAdjacent) {
        executeSwap(selectedTile.row, selectedTile.col, r, c);
        setSelectedTile(null);
      } else {
        sounds.playTap();
        setSelectedTile({ row: r, col: c });
      }
    }
  };

  // Touch / Drag Gesture Handlers for Mobile swipe-swapping!
  const handlePointerDown = (r: number, c: number, e: React.PointerEvent) => {
    if (isProcessing || gameStatus !== 'playing') return;
    pointerStartRef.current = { row: r, col: c, x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (r: number, c: number, e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // If dragged at least 25px in a cardinal direction
    if (distance > 25) {
      let targetRow = pointerStartRef.current.row;
      let targetCol = pointerStartRef.current.col;

      if (Math.abs(dx) > Math.abs(dy)) {
        targetCol += dx > 0 ? 1 : -1;
      } else {
        targetRow += dy > 0 ? 1 : -1;
      }

      if (targetRow >= 0 && targetRow < GRID_SIZE && targetCol >= 0 && targetCol < GRID_SIZE) {
        executeSwap(pointerStartRef.current.row, pointerStartRef.current.col, targetRow, targetCol);
        setSelectedTile(null);
      }
    }
    pointerStartRef.current = null;
  };

  // Trigger Companion Ultimate Ability with Unique Effects & Banner Flash!
  const handlePetPower = () => {
    if (petEnergy < 100) return;
    sounds.playVictory();
    setPetEnergy(0);

    setPetBanner(`${activePet.name}: ${activePet.abilityTitle}! ✨`);
    setTimeout(() => setPetBanner(null), 2000);

    const nextBoard = board.map((row) => row.map((tile) => ({ ...tile })));

    if (activePet.id === 'pet-fox') {
      // Fox incinerates entire bottom row with fire
      sounds.playRocket();
      const targetRow = GRID_SIZE - 1;
      for (let i = 0; i < GRID_SIZE; i++) {
        nextBoard[targetRow][i].isMatched = true;
        if (nextBoard[targetRow][i].obstacle === 'crate') {
          nextBoard[targetRow][i].obstacle = null;
          setCratesDestroyed((prev) => prev + 1);
        }
      }
      setFlowersCollected((prev) => prev + 4);
      setScore((prev) => prev + 1800);
      addFloatingText('EMBER BLAZE! 🔥', 150, 200, '#FF4500');
    } else if (activePet.id === 'pet-panda') {
      // Panda gives +5 extra moves
      sounds.playSpeedUp();
      setMovesLeft((prev) => prev + 5);
      addFloatingText('+5 MOVES! 🎋', 150, 150, '#7afac0');
    } else {
      // Bunny spawns 2 Bloom Rockets
      sounds.playRocket();
      const r1 = Math.floor(Math.random() * GRID_SIZE);
      const c1 = Math.floor(Math.random() * GRID_SIZE);
      const r2 = (r1 + 3) % GRID_SIZE;
      const c2 = (c1 + 4) % GRID_SIZE;

      nextBoard[r1][c1].type = 'special_rocket';
      nextBoard[r2][c2].type = 'special_rocket';
      addFloatingText('STARFALL ROCKETS! 🚀', 150, 100, '#d0bcff');

      setTimeout(() => triggerRocket(r1, c1), 300);
    }

    setBoard(nextBoard);
    setTimeout(() => {
      const filled = dropAndFill(nextBoard);
      setBoard(filled);
      setTimeout(() => resolveBoard(filled, 1), 200);
    }, 250);
  };

  // Check Win / Loss condition
  useEffect(() => {
    if (flowersCollected >= level.targetFlowers && cratesDestroyed >= level.targetCrates) {
      if (gameStatus === 'playing') {
        sounds.playVictory();
        setGameStatus('won');
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.5 },
        });
      }
    } else if (movesLeft <= 0 && !isProcessing) {
      if (gameStatus === 'playing') {
        setGameStatus('lost');
      }
    }
  }, [flowersCollected, cratesDestroyed, movesLeft, isProcessing, level, gameStatus]);

  return (
    <div className="relative w-full h-[100dvh] flex flex-col items-center justify-between px-2 sm:px-4 pt-16 pb-6 select-none overflow-hidden touch-none">
      {/* Blurred World Background */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: `url('${ASSETS.gameplayBg}')` }}
      >
        <div className="absolute inset-0 bg-[#2A0A5E]/40 backdrop-blur-md" />
      </div>

      {/* Companion Ability Banner Flash */}
      <AnimatePresence>
        {petBanner && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.1, y: -20 }}
            className="fixed top-20 z-50 bg-gradient-to-r from-[#5517be] via-[#7afac0] to-[#5517be] p-0.5 rounded-full shadow-[0_0_30px_#7afac0]"
          >
            <div className="bg-[#1c0838] px-6 py-2 rounded-full flex items-center gap-2 text-white font-black text-sm uppercase tracking-wider">
              <Zap className="w-5 h-5 text-[#FFD700] fill-[#FFD700] animate-bounce" />
              {petBanner}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header Controls */}
      <header className="fixed top-0 left-0 right-0 h-16 z-50 px-4 flex items-center justify-between bg-[#331566]/70 backdrop-blur-xl border-b border-white/10">
        <button
          onClick={() => {
            sounds.playTap();
            onExit();
          }}
          className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full border border-[#7afac0] overflow-hidden">
            <img src={activePet.imageUrl} alt={activePet.name} className="w-full h-full object-cover" />
          </div>
          <span className="font-extrabold text-sm sm:text-base text-[#d0bcff]">
            {t.level} {level.id}: {level.title}
          </span>
        </div>

        <div className="flex items-center gap-1 glass-panel px-3 py-1 rounded-full text-xs font-bold text-[#FFD700]">
          <Star className="w-3.5 h-3.5 fill-[#FFD700]" />
          <span>{score}</span>
        </div>
      </header>

      {/* Level Goals & Moves (Floating Island) */}
      <div className="relative z-10 w-full max-w-sm glass-panel rounded-2xl p-3 sm:p-4 mb-2 flex justify-between items-center shadow-2xl border border-white/20 mt-2">
        {/* Goals */}
        <div className="flex flex-col gap-1.5">
          <div className="text-[11px] font-black text-[#cbc3d7]/80 uppercase tracking-wider">
            {t.targets}
          </div>
          <div className="flex gap-2">
            {/* Flowers target */}
            <div className="flex items-center gap-1.5 bg-[#1c0838]/80 rounded-full px-2.5 py-1 border border-white/10">
              <div className="w-6 h-6 rounded-full bg-[#5517be] flex items-center justify-center shadow-inner text-xs">
                🌸
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-white">
                {flowersCollected}/{level.targetFlowers}
              </span>
            </div>

            {/* Crates target */}
            <div className="flex items-center gap-1.5 bg-[#1c0838]/80 rounded-full px-2.5 py-1 border border-white/10">
              <div className="w-6 h-6 rounded-md bg-[#8B5A2B] obstacle-3d flex items-center justify-center text-xs" aria-label="Kutu engeli">
                <svg className="w-4 h-4 text-[#FFD700]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M3 9h18M3 15h18M9 3v18M15 3v18" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-white">
                {cratesDestroyed}/{level.targetCrates}
              </span>
            </div>
          </div>
        </div>

        {/* Moves Counter */}
        <div className="flex flex-col items-center">
          <div className="text-[10px] font-black text-[#cbc3d7]/80 uppercase tracking-wider mb-0.5">
            {t.moves}
          </div>
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-[3px] border-[#7afac0] bg-[#1c0838] flex items-center justify-center shadow-[0_0_20px_rgba(78,222,163,0.4)]">
            <span
              className={`text-xl sm:text-2xl font-black ${
                movesLeft <= 5 ? 'text-[#ba1a1a] animate-ping' : 'text-[#7afac0]'
              }`}
            >
              {movesLeft}
            </span>
          </div>
        </div>
      </div>

      {/* 8x8 Match-3 Game Board */}
      <div
        className="relative z-10 w-full max-w-sm aspect-square glass-panel rounded-3xl p-2.5 shadow-[0_15px_50px_rgba(0,0,0,0.5)] border border-white/20"
      >
        <div className="w-full h-full grid grid-cols-8 grid-rows-8 gap-1 relative">
          {board.map((row, r) =>
            row.map((tile, c) => {
              const isSelected = selectedTile?.row === r && selectedTile?.col === c;
              const isHinted =
                (hintTiles?.r1 === r && hintTiles?.c1 === c) ||
                (hintTiles?.r2 === r && hintTiles?.c2 === c);

              return (
                <motion.div
                  key={tile.id}
                  layout
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  onClick={() => handleTileClick(r, c)}
                  onPointerDown={(e) => handlePointerDown(r, c, e)}
                  onPointerUp={(e) => handlePointerUp(r, c, e)}
                  className={`w-full h-full rounded-xl flex items-center justify-center relative cursor-pointer select-none transition-transform ${
                    isSelected
                      ? 'ring-3 ring-[#7afac0] scale-110 z-20 shadow-xl'
                      : isHinted
                      ? 'ring-2 ring-[#FFD700] animate-bounce z-10'
                      : 'hover:brightness-110 active:scale-90'
                  } ${
                    tile.obstacle === 'crate'
                      ? 'bg-[#8B5A2B] obstacle-3d border border-[#5C3A21]'
                      : 'bg-[#573B8A]/40'
                  }`}
                >
                  {/* Ice Overlay */}
                  {tile.obstacle === 'ice' && (
                    <div className="absolute inset-0 bg-[#ADC6FF]/60 backdrop-blur-sm border-2 border-white/80 rounded-xl z-10 flex items-center justify-center pointer-events-none" aria-label="Buz engeli">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M13 16h6l-3-3M5 8l3 3M12 12H7m5 5l3-3M5 4l3 3M7 20l3-3M12 4l3 3" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}

                  {/* Tile Visuals */}
                  {tile.type === 'pink_flower' && (
                    <div className="w-[82%] h-[82%] rounded-full bg-[#FF69B4] shadow-[inset_0_-3px_5px_rgba(0,0,0,0.25)] flex items-center justify-center" aria-label="Pembe çiçek taşı">
                      <svg className="w-6 h-6 text-[#FFB6C1]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}

                  {tile.type === 'blue_crystal' && (
                    <div className="w-[78%] h-[78%] rounded-sm bg-[#87CEEB] transform rotate-45 shadow-[inset_0_-3px_5px_rgba(0,0,0,0.25)] flex items-center justify-center" aria-label="Mavi kristal taşı">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M12 2L15 10l6 2M12 2l-3 6L3 10M12 22l3-6-6-2-3 6Z" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}

                  {tile.type === 'green_seed' && (
                    <div className="w-[82%] h-[82%] rounded-t-full rounded-b-md bg-[#98FB98] shadow-[inset_0_-3px_5px_rgba(0,0,0,0.25)] flex items-center justify-center" aria-label="Yeşil tohum taşı">
                      <svg className="w-6 h-6 text-[#22c55e]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M5 12a3 3 0 013-3h4a3 3 0 013 3v4a3 3 0 01-3 3H8a3 3 0 01-3-3z" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}

                  {tile.type === 'purple_magic' && (
                    <div className="w-[82%] h-[82%] rounded-full bg-[#5517be] shadow-[inset_0_-3px_5px_rgba(0,0,0,0.3)] flex items-center justify-center" aria-label="Mor sihir taşı">
                      <svg className="w-6 h-6 text-[#d0bcff]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M12 2C7 2 3 6 3 10s4 8 8 8 8-4 8-8-4-8-8-8ZM12 22c-4.4 0-8-3.6-8-8s3.6-8 8-8 8 3.6 8 8-3.6 8-8 8Z" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}

                  {tile.type === 'special_rocket' && (
                    <div className="w-[90%] h-[90%] rounded-full bg-[#ba1a1a] magical-glow flex items-center justify-center animate-pulse">
                      <Rocket className="w-4 h-4 text-white" />
                    </div>
                  )}

                  {tile.type === 'special_bomb' && (
                    <div className="w-[90%] h-[90%] rounded-full bg-[#494454] magical-glow flex items-center justify-center animate-pulse">
                      <Bomb className="w-4 h-4 text-[#FFD700]" />
                    </div>
                  )}

                  {tile.type === 'special_rainbow' && (
                    <div className="w-[90%] h-[90%] rounded-full bg-gradient-to-tr from-pink-500 via-amber-300 to-cyan-400 magical-glow flex items-center justify-center animate-spin">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>

        {/* Floating texts & points */}
        {floatingTexts.map((f) => (
          <motion.div
            key={f.id}
            initial={{ opacity: 1, y: 0, scale: 0.8 }}
            animate={{ opacity: 0, y: -40, scale: 1.2 }}
            transition={{ duration: 0.8 }}
            style={{ left: f.x, top: f.y, color: f.color }}
            className="absolute z-50 font-black text-sm sm:text-base pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] whitespace-nowrap"
          >
            {f.text}
          </motion.div>
        ))}
      </div>

      {/* Active Companion Power Bar & Bottom Boosters */}
      <div className="relative z-20 w-full max-w-sm flex flex-col gap-2">
        {/* Companion Power Charge */}
        <div className="flex items-center gap-3 glass-panel px-3.5 py-2 rounded-2xl border border-white/15">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={petEnergy < 100}
            onClick={handlePetPower}
            className={`w-11 h-11 rounded-full border-2 ${
              petEnergy >= 100
                ? 'border-[#7afac0] bg-[#006c49] animate-bounce cursor-pointer shadow-[0_0_15px_#7afac0]'
                : 'border-white/20 bg-[#1c0838] opacity-70 cursor-not-allowed'
            } overflow-hidden p-0.5 relative`}
            title={activePet.abilityTitle}
          >
            <img src={activePet.imageUrl} alt={activePet.name} className="w-full h-full object-contain" />
          </motion.button>

          <div className="flex-1">
            <div className="flex justify-between text-[11px] font-extrabold mb-1">
              <span className="text-[#d0bcff]">{activePet.name}</span>
              <span className="text-[#7afac0]">{petEnergy >= 100 ? t.companionAbilityReady : `${petEnergy}%`}</span>
            </div>
            <div className="h-2.5 rounded-full progress-trench overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5517be] to-[#7afac0] transition-all duration-300"
                style={{ width: `${petEnergy}%` }}
              />
            </div>
          </div>
        </div>

        {/* Booster Bar */}
        <div className="flex justify-center gap-4 py-1">
          {/* Hammer Booster */}
          <button
            onClick={() => {
              sounds.playTap();
              setActiveBooster(activeBooster === 'hammer' ? null : 'hammer');
            }}
            className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center relative squishy-btn-purple cursor-pointer ${
              activeBooster === 'hammer' ? 'ring-3 ring-[#7afac0] scale-110 bg-[#6d3bd7]' : 'bg-[#331566]'
            }`}
            title={t.smashTile}
          >
            <span className="absolute -top-1.5 -right-1.5 bg-[#ba1a1a] text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black border border-white">
              {stats.boosters.hammer}
            </span>
            <Wrench className="w-6 h-6 text-[#d0bcff]" />
          </button>

          {/* Magic Wand Booster */}
          <button
            onClick={() => {
              sounds.playTap();
              setActiveBooster(activeBooster === 'wand' ? null : 'wand');
            }}
            className={`w-15 h-15 sm:w-16 sm:h-16 rounded-full flex items-center justify-center relative squishy-btn-gold cursor-pointer ${
              activeBooster === 'wand' ? 'ring-3 ring-[#7afac0] scale-110 bg-[#944b00]' : 'bg-[#713800]'
            }`}
            title={t.clearColor}
          >
            <span className="absolute -top-1.5 -right-1.5 bg-[#ba1a1a] text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black border border-white">
              {stats.boosters.wand}
            </span>
            <Wand2 className="w-7 h-7 text-[#ffdcc5]" />
          </button>

          {/* Shuffle Booster */}
          <button
            onClick={() => {
              if (stats.boosters.shuffle <= 0) {
                alert('Out of Shuffle boosters! Purchase more in the sanctuary.');
                return;
              }
              sounds.playBooster();
              onUpdateStats({
                boosters: { ...stats.boosters, shuffle: stats.boosters.shuffle - 1 },
              });
              const nextBoard = board.map((row) =>
                row.map((tile) => ({
                  ...tile,
                  type: BASIC_TILES[Math.floor(Math.random() * BASIC_TILES.length)],
                  isNew: true,
                }))
              );
              setBoard(nextBoard);
              addFloatingText(t.shuffleBoard, 150, 150, '#7afac0');
            }}
            className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#331566] flex items-center justify-center relative squishy-btn-purple cursor-pointer"
            title={t.shuffleBoard}
          >
            <span className="absolute -top-1.5 -right-1.5 bg-[#006c49] text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-black border border-white">
              {stats.boosters.shuffle}
            </span>
            <RefreshCw className="w-6 h-6 text-[#d0bcff]" />
          </button>
        </div>
      </div>

      {/* VICTORY MODAL */}
      <AnimatePresence>
        {gameStatus === 'won' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.7, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="glass-panel bg-[#331566] border-2 border-[#7afac0] rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-[#7afac0] flex items-center justify-center shadow-lg mb-2">
                <Trophy className="w-9 h-9 text-[#003822]" />
              </div>
              <h3 className="text-3xl font-black text-[#7afac0] mb-1">
                {t.levelCleared}
              </h3>
              <p className="text-xs font-bold text-[#d0bcff] uppercase tracking-wider mb-4">
                {t.enchantedMastery}
              </p>

              {/* 3 Stars */}
              <div className="flex justify-center gap-2 mb-4">
                {[1, 2, 3].map((s) => (
                  <motion.div
                    key={s}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: s * 0.15 }}
                  >
                    <Star className="w-10 h-10 text-[#FFD700] fill-[#FFD700] drop-shadow-[0_0_12px_#FFD700]" />
                  </motion.div>
                ))}
              </div>

              {/* Rewards Box */}
              <div className="bg-[#1c0838]/90 rounded-2xl p-4 mb-5 border border-white/10 flex justify-around items-center">
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-[#cbc3d7]">{t.score}</span>
                  <span className="text-lg font-black text-white">{score}</span>
                </div>
                <div className="w-px h-8 bg-white/10" />
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-[#cbc3d7]">{t.gems}</span>
                  <span className="text-lg font-black text-[#7afac0]">+{level.rewards.gems}</span>
                </div>
                <div className="w-px h-8 bg-white/10" />
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-[#cbc3d7]">{t.coins}</span>
                  <span className="text-lg font-black text-[#FFD700]">+{level.rewards.coins}</span>
                </div>
              </div>

              <button
                onClick={() => {
                  sounds.playTap();
                  onCompleteLevel(3, score, level.rewards);
                }}
                className="w-full py-4 bg-[#006c49] text-white font-black rounded-full squishy-btn tracking-wider uppercase cursor-pointer text-base"
              >
                {t.claimAndContinue}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OUT OF MOVES MODAL */}
      <AnimatePresence>
        {gameStatus === 'lost' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.7, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="glass-panel bg-[#331566] border-2 border-[#ba1a1a] rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-[#ba1a1a] flex items-center justify-center shadow-lg mb-2">
                <Flame className="w-9 h-9 text-white" />
              </div>
              <h3 className="text-2xl font-black text-white mb-1">
                {t.outOfMoves}
              </h3>
              <p className="text-xs font-medium text-[#cbc3d7] mb-5">
                {t.outOfMovesDesc}
              </p>

              {/* Add +5 moves */}
              <button
                onClick={() => {
                  if (stats.gems >= 50) {
                    sounds.playSpeedUp();
                    onUpdateStats({ gems: stats.gems - 50 });
                    setMovesLeft(5);
                    setGameStatus('playing');
                  } else {
                    alert('Not enough gems! Retry or visit shop.');
                  }
                }}
                className="w-full py-3.5 bg-[#7afac0] text-[#003822] font-black rounded-full squishy-btn tracking-wider uppercase cursor-pointer text-sm mb-2.5 shadow-lg"
              >
                {t.extraMovesOffer}
              </button>

              <button
                onClick={() => {
                  sounds.playTap();
                  initBoard();
                }}
                className="w-full py-3 bg-[#5517be] text-white font-bold rounded-full squishy-btn-purple tracking-wider cursor-pointer text-xs mb-2"
              >
                {t.retryLevel}
              </button>

              <button
                onClick={() => {
                  sounds.playTap();
                  onExit();
                }}
                className="text-xs font-bold text-[#cbc3d7]/80 hover:text-white py-1"
              >
                {t.returnToMap}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

