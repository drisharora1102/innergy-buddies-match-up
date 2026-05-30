import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BadgeCheck, Check, Clock, RefreshCw, Sparkles, Star, Users } from 'lucide-react';
import innergyLogo from './assets/innergy-logo-removebg.png';
import './styles.css';

const ACTIVE_MATCH_COUNT = 5;
const BORDER_COLORS = [
  '#007B83',
  '#04A6A6',
  '#0E7490',
  '#22C55E',
  '#E2A83A',
  '#F472B6',
  '#8B5CF6',
  '#F97316',
  '#EF4444',
  '#3B82F6'
];

const MATCH_POOL = [
  { id: 'stressed', feeling: 'Feeling stressed', feature: 'Meditation Videos' },
  { id: 'spiritual-guidance', feeling: 'Need spiritual guidance', feature: 'Ask Maharaj Ji' },
  { id: 'daily-inspiration', feeling: 'Need daily inspiration', feature: 'Illumination Video' },
  { id: 'grateful', feeling: 'Feeling grateful', feature: 'Gratitude Journal' },
  { id: 'self-reflection', feeling: 'Need self-reflection', feature: 'Introspection Diary' },
  { id: 'low-energy', feeling: 'Low energy', feature: 'Fitness Videos' },
  { id: 'unhealthy', feeling: 'Feeling unhealthy', feature: 'Nutrition Recipes' },
  { id: 'sleeping', feeling: 'Trouble sleeping', feature: 'Sleep Videos' },
  { id: 'kids-bored', feeling: 'Kids feeling bored', feature: 'Kids Videos' },
  { id: 'community', feeling: 'Want to connect to community', feature: 'Group Chat with SOS Members' },
  { id: 'app-confused', feeling: 'Feeling confused on the app', feature: 'Innergy Guide' },
  { id: 'track-emotions', feeling: 'Want to track emotions', feature: 'Mood Check-In' },
  { id: 'seva-opportunities', feeling: 'Looking for seva opportunities', feature: 'Apply for Volunteering' }
].map((pair, order) => ({ ...pair, order }));

function shuffle(items) {
  return [...items]
    .map((item) => ({ item, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ item }) => item);
}

function selectRoundPairs() {
  return shuffle(MATCH_POOL)
    .slice(0, ACTIVE_MATCH_COUNT)
    .sort((a, b) => a.order - b.order);
}

function createVisuals(count) {
  return Array.from({ length: count }, () => ({
    border: BORDER_COLORS[Math.floor(Math.random() * BORDER_COLORS.length)]
  }));
}

function createRound() {
  const activePairs = selectRoundPairs();
  return {
    activePairs,
    features: shuffle(activePairs),
    leftVisuals: createVisuals(activePairs.length),
    rightVisuals: createVisuals(activePairs.length)
  };
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function pieceStyle(visual = {}) {
  return {
    '--piece-border': visual.border || '#007B83'
  };
}

function playTone(type) {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.connect(gain);
  gain.connect(context.destination);

  oscillator.type = type === 'success' ? 'sine' : 'triangle';
  oscillator.frequency.setValueAtTime(type === 'success' ? 540 : 180, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(type === 'success' ? 980 : 120, context.currentTime + 0.16);
  gain.gain.setValueAtTime(0.001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(type === 'success' ? 0.13 : 0.07, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.22);
}

function InnergyLogo({ glowing = false }) {
  return (
    <div className={`logo-mark ${glowing ? 'logo-mark--glow' : ''}`} aria-label="Innergy logo">
      <img src={innergyLogo} alt="Innergy" draggable="false" />
    </div>
  );
}

function PuzzleShape({ side = 'left' }) {
  const leftPath =
    'M14 8H42C42 20 51 28 62 28C73 28 82 20 82 8H92C96 8 100 12 100 16V41C116 42 126 50 126 60C126 70 116 78 100 79V104C100 108 96 112 92 112H82C82 100 73 92 62 92C51 92 42 100 42 112H14C10 112 6 108 6 104V16C6 12 10 8 14 8Z';
  const rightPath =
    'M28 8H106C110 8 114 12 114 16V104C114 108 110 112 106 112H82C82 100 73 92 62 92C51 92 42 100 42 112H28C24 112 20 108 20 104V79C36 78 46 70 46 60C46 50 36 42 20 41V16C20 12 24 8 28 8Z';
  const glossLeft =
    'M18 18H44C48 29 55 34 62 34C69 34 76 29 80 18H88V49C101 50 108 54 108 60C108 66 101 70 88 71V94H84C77 80 70 75 62 75C54 75 47 80 40 94H18V18Z';
  const glossRight =
    'M36 18H100V94H84C77 80 70 75 62 75C54 75 47 80 40 94H34V71C47 70 54 66 54 60C54 54 47 50 34 49V18Z';
  const path = side === 'right' ? rightPath : leftPath;

  return (
    <svg className="piece-shape" viewBox="0 0 120 120" aria-hidden="true">
      <path className="piece-shadow" d={path} />
      <path className="piece-body" d={path} />
      <path className="piece-gloss" d={side === 'right' ? glossRight : glossLeft} />
      <path className="piece-stroke" d={path} />
    </svg>
  );
}

function PuzzlePiece({
  pair,
  label,
  side = 'left',
  visual,
  matched = false,
  wrong = false,
  hovered = false,
  draggingSource = false,
  onPointerDown,
  disabled = false,
  innerRef,
  asButton = false
}) {
  const Tag = asButton ? 'button' : 'div';
  const className = [
    'puzzle-piece',
    `puzzle-piece--${side}`,
    matched ? 'is-matched' : '',
    wrong ? 'is-wrong' : '',
    hovered ? 'is-hovered' : '',
    draggingSource ? 'is-dragging-source' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const props = asButton
    ? { type: 'button', onPointerDown, disabled, 'aria-label': `${label} puzzle piece` }
    : { role: 'listitem', 'aria-label': `${label} drop target` };

  return (
    <Tag ref={innerRef} className={className} style={pieceStyle(visual)} {...props}>
      <PuzzleShape side={side} />
      <span className="piece-label">{label}</span>
      {matched && (
        <span className="match-check" aria-hidden="true">
          <Check size={16} />
        </span>
      )}
      <span className="tap-spark" aria-hidden="true" />
    </Tag>
  );
}

function LockedPair({ pair }) {
  return (
    <div className="locked-pair" aria-label={`${pair.feeling} matched with ${pair.feature}`}>
      <div className="lock-half lock-half--left" style={pieceStyle({ border: '#008C96' })}>
        <PuzzleShape side="left" />
        <span className="piece-label">{pair.feeling}</span>
      </div>
      <div className="lock-half lock-half--right" style={pieceStyle({ border: '#008C96' })}>
        <PuzzleShape side="right" />
        <span className="piece-label">{pair.feature}</span>
      </div>
      <span className="lock-burst" aria-hidden="true">
        <Check size={14} />
      </span>
    </div>
  );
}

function Welcome({ onStart }) {
  const [buddyOne, setBuddyOne] = useState('');
  const [buddyTwo, setBuddyTwo] = useState('');

  return (
    <main className="screen welcome-screen">
      <div className="bubble-field" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <section className="welcome-card">
        <div className="welcome-hero">
          <InnergyLogo />
          <div className="hero-copy">
            <p className="eyebrow">Innergy Buddies Match-Up</p>
            <h1>
              <span className="welcome-line">Welcome</span>
              <span className="buddies-line">Innergy Buddies</span>
            </h1>
            <p className="tagline">Complete the challenge together</p>
          </div>
        </div>

        <div className="name-panel">
          <label>
            <span>Buddy 1 Name</span>
            <input
              value={buddyOne}
              onChange={(event) => setBuddyOne(event.target.value)}
              placeholder="Buddy 1"
              autoComplete="off"
            />
          </label>
          <label>
            <span>Buddy 2 Name</span>
            <input
              value={buddyTwo}
              onChange={(event) => setBuddyTwo(event.target.value)}
              placeholder="Buddy 2"
              autoComplete="off"
            />
          </label>
        </div>

        <button
          className="primary-button start-button"
          onClick={() => onStart({ buddyOne: buddyOne.trim() || 'Buddy 1', buddyTwo: buddyTwo.trim() || 'Buddy 2' })}
        >
          <Sparkles size={22} />
          Start Challenge
        </button>
      </section>
    </main>
  );
}

function Game({ buddies, onComplete }) {
  const [round, setRound] = useState(() => createRound());
  const [matched, setMatched] = useState({});
  const [dragging, setDragging] = useState(null);
  const [badTarget, setBadTarget] = useState(null);
  const [hoverTarget, setHoverTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const featureRefs = useRef({});
  const matchedCount = Object.keys(matched).length;
  const progress = Math.round((matchedCount / round.activePairs.length) * 100);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (matchedCount === round.activePairs.length) {
      const finish = window.setTimeout(() => onComplete(elapsed), 850);
      return () => window.clearTimeout(finish);
    }
  }, [elapsed, matchedCount, onComplete, round.activePairs.length]);

  function getTargetAtPoint(x, y) {
    return round.features.find((feature) => {
      const node = featureRefs.current[feature.id];
      if (!node || matched[feature.id]) return false;
      const rect = node.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    });
  }

  function startDrag(event, pair, visual) {
    if (matched[pair.id]) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    setDragging({
      id: pair.id,
      label: pair.feeling,
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
      visual
    });
  }

  function moveDrag(event) {
    if (!dragging || event.pointerId !== dragging.pointerId) return;
    const target = getTargetAtPoint(event.clientX, event.clientY);
    setHoverTarget((current) => (current === target?.id ? current : target?.id || null));
    setDragging((current) => ({
      ...current,
      x: event.clientX - current.offsetX,
      y: event.clientY - current.offsetY
    }));
  }

  function endDrag(event) {
    if (!dragging || event.pointerId !== dragging.pointerId) return;

    const target = getTargetAtPoint(event.clientX, event.clientY);

    if (target?.id === dragging.id) {
      setMatched((current) => ({ ...current, [dragging.id]: true }));
      setFeedback({ type: 'success', text: 'Great match!' });
      playTone('success');
    } else if (target) {
      setBadTarget(target.id);
      setFeedback({ type: 'error', text: 'Try again!' });
      playTone('error');
      window.setTimeout(() => setBadTarget(null), 520);
    }

    window.setTimeout(() => setFeedback(null), 760);
    setHoverTarget(null);
    setDragging(null);
  }

  function restartRound() {
    featureRefs.current = {};
    setRound(createRound());
    setMatched({});
    setElapsed(0);
    setDragging(null);
    setHoverTarget(null);
    setFeedback(null);
  }

  return (
    <main className="screen game-screen" onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
      <div className="bubble-field" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <section className="game-shell">
        <header className="game-header">
          <div className="game-title-lockup">
            <InnergyLogo />
            <div>
              <h1>Innergy Buddies Match-Up</h1>
              <p>Drag a feeling tile onto the feature that helps.</p>
            </div>
          </div>
          <div className="status-cluster">
            <span className="status-pill">
              <Check size={17} />
              {matchedCount} / {round.activePairs.length}
            </span>
            <span className="status-pill">
              <Clock size={17} />
              {formatTime(elapsed)}
            </span>
            <button className="icon-button" onClick={restartRound} aria-label="Restart round">
              <RefreshCw size={20} />
            </button>
          </div>
        </header>

        <div className="round-bar">
          <div className="buddy-strip">
            <Users size={18} />
            <span>{buddies.buddyOne}</span>
            <span className="plus">+</span>
            <span>{buddies.buddyTwo}</span>
          </div>
          <div className="progress-card">
            <strong>{ACTIVE_MATCH_COUNT} from {MATCH_POOL.length}</strong>
            <div className="progress-rail" aria-hidden="true">
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>

        {feedback && <div className={`feedback-pop feedback-pop--${feedback.type}`}>{feedback.text}</div>}

        <section className="match-board">
          <div className="match-row">
            <h2>Feeling / Need</h2>
            <div className="piece-list" role="list">
              {round.activePairs.map((pair, index) => (
                <PuzzlePiece
                  key={pair.id}
                  pair={pair}
                  label={pair.feeling}
                  side="left"
                  visual={round.leftVisuals[index]}
                  matched={Boolean(matched[pair.id])}
                  draggingSource={dragging?.id === pair.id}
                  onPointerDown={(event) => startDrag(event, pair, round.leftVisuals[index])}
                  disabled={Boolean(matched[pair.id])}
                  asButton
                />
              ))}
            </div>
          </div>

          <div className="locked-pairs" aria-label="Matched puzzle pairs">
            {round.activePairs.map((pair) => (
              <div key={pair.id} className={`locked-slot ${matched[pair.id] ? 'has-pair' : ''}`}>
                {matched[pair.id] ? <LockedPair pair={pair} /> : <span className="empty-lock" />}
              </div>
            ))}
          </div>

          <div className="match-row">
            <h2>Innergy Feature</h2>
            <div className="piece-list" role="list">
              {round.features.map((feature, index) => (
                <PuzzlePiece
                  key={feature.id}
                  pair={feature}
                  label={feature.feature}
                  side="right"
                  visual={round.rightVisuals[index]}
                  matched={Boolean(matched[feature.id])}
                  wrong={badTarget === feature.id}
                  hovered={hoverTarget === feature.id}
                  innerRef={(node) => {
                    featureRefs.current[feature.id] = node;
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      </section>

      {dragging && (
        <div
          className="drag-ghost puzzle-piece puzzle-piece--left"
          style={{
            ...pieceStyle(dragging.visual),
            left: dragging.x,
            top: dragging.y,
            width: dragging.width,
            height: dragging.height
          }}
        >
          <PuzzleShape side="left" />
          <span className="piece-label">{dragging.label}</span>
        </div>
      )}
    </main>
  );
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 86 }, (_, index) => ({
        id: index,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 1.8}s`,
        duration: `${2.6 + Math.random() * 2.2}s`,
        color: ['#D99A2B', '#71D99E', '#FFFFFF', '#38BDF8', '#07576A', '#F472B6', '#14B8A6'][index % 7]
      })),
    []
  );

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece) => (
        <i
          key={piece.id}
          style={{
            left: piece.left,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
            background: piece.color
          }}
        />
      ))}
    </div>
  );
}

function Completion({ buddies, elapsed, onPlayAgain, onNewBuddies }) {
  return (
    <main className="screen completion-screen">
      <div className="bubble-field" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <Confetti />
      <section className="achievement-card">
        <InnergyLogo glowing />
        <div className="reward-badge">
          <BadgeCheck size={25} />
          {ACTIVE_MATCH_COUNT} / {ACTIVE_MATCH_COUNT}
        </div>
        <h1>You Are Officially INNERGIZED</h1>
        <p className="kid-win-copy">Super teamwork, super calm, super bright.</p>
        <div className="winner-names">
          <span>{buddies.buddyOne}</span>
          <span>{buddies.buddyTwo}</span>
        </div>
        <p className="score-line">{ACTIVE_MATCH_COUNT} / {ACTIVE_MATCH_COUNT} Matches Completed</p>
        <p className="time-line">Completion time: {formatTime(elapsed)}</p>
        <div className="star-row" aria-hidden="true">
          <Star />
          <Star />
          <Star />
          <Star />
          <Star />
        </div>
        <div className="action-row">
          <button className="secondary-button" onClick={onPlayAgain}>
            <RefreshCw size={20} />
            Play Again
          </button>
          <button className="primary-button" onClick={onNewBuddies}>
            <Users size={20} />
            New Buddies
          </button>
        </div>
      </section>
    </main>
  );
}

function App() {
  const [screen, setScreen] = useState('welcome');
  const [buddies, setBuddies] = useState({ buddyOne: 'Buddy 1', buddyTwo: 'Buddy 2' });
  const [finalTime, setFinalTime] = useState(0);

  function startChallenge(nextBuddies) {
    setBuddies(nextBuddies);
    setFinalTime(0);
    setScreen('game');
  }

  function completeChallenge(elapsed) {
    setFinalTime(elapsed);
    setScreen('complete');
  }

  if (screen === 'welcome') {
    return <Welcome onStart={startChallenge} />;
  }

  if (screen === 'complete') {
    return (
      <Completion
        buddies={buddies}
        elapsed={finalTime}
        onPlayAgain={() => setScreen('game')}
        onNewBuddies={() => setScreen('welcome')}
      />
    );
  }

  return <Game key={`${buddies.buddyOne}-${buddies.buddyTwo}-${screen}`} buddies={buddies} onComplete={completeChallenge} />;
}

createRoot(document.getElementById('root')).render(<App />);
