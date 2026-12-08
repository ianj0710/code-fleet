const laneCentres = [60, 180, 300];
const sea = '#102a47', mint = '#70f1d1', gold = '#ffd56b', coral = '#ff87a0';

export function createArcade() {
  const element = document.createElement('section');
  element.className = 'panel arcade';
  element.innerHTML = `
    <h2>Beacon Run</h2>
    <p>Steer left or right to collect yellow beacons and dodge pink reefs.</p>
    <div class="arcade-status">
      <strong data-score>Score 0</strong><span data-hull>Hull 3/3</span>
    </div>
    <canvas width="360" height="200" tabindex="0" aria-label="Beacon Run. Use the left and right arrow keys to steer."></canvas>
    <p data-message role="status">Play while you wait. Your score is just for this game.</p>
    <div class="arcade-controls">
      <button type="button" data-move="-1" aria-label="Steer left">← Left</button>
      <button type="button" class="primary" data-play>Play</button>
      <button type="button" data-move="1" aria-label="Steer right">Right →</button>
    </div>`;
  const canvas = element.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const play = element.querySelector('[data-play]');
  const message = element.querySelector('[data-message]');
  const scoreLabel = element.querySelector('[data-score]');
  const hullLabel = element.querySelector('[data-hull]');
  let lane = 1, score = 0, hull = 3, frame = null, previous = null, spawnIn = 0;
  let running = false, waves = [];

  function paint() {
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, 360, 200);
    ctx.strokeStyle = '#375878';
    ctx.setLineDash([5, 6]);
    for (const x of [120, 240]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 200);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const wave of waves) {
      const x = laneCentres[wave.lane], y = wave.y;
      ctx.fillStyle = wave.reef ? coral : gold;
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      if (wave.reef) {
        ctx.lineTo(x + 13, y + 9);
        ctx.lineTo(x - 13, y + 9);
      } else {
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x, y + 10);
        ctx.lineTo(x - 9, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    const x = laneCentres[lane];
    ctx.fillStyle = mint;
    ctx.beginPath();
    ctx.moveTo(x, 159);
    ctx.lineTo(x + 13, 173);
    ctx.lineTo(x + 9, 188);
    ctx.lineTo(x - 9, 188);
    ctx.lineTo(x - 13, 173);
    ctx.closePath();
    ctx.fill();
  }

  function showScore() {
    scoreLabel.textContent = `Score ${score}`;
    hullLabel.textContent = `Hull ${hull}/3`;
  }

  function tick(now) {
    const elapsed = Math.min(50, now - (previous ?? now));
    previous = now;
    spawnIn -= elapsed;
    if (spawnIn <= 0) {
      const beaconLane = Math.floor(Math.random() * 3);
      waves.push({lane:beaconLane, y:-10, reef:false},
        {lane:(beaconLane + 1 + Math.floor(Math.random() * 2)) % 3, y:-10, reef:true});
      spawnIn = 820;
    }
    for (const wave of waves) {
      const before = wave.y;
      wave.y += elapsed * (0.13 + Math.min(score, 14) * 0.003);
      if (before < 173 && wave.y >= 173 && wave.lane === lane) {
        wave.y = 220;
        if (wave.reef) hull--;
        else score++;
        showScore();
      }
    }
    waves = waves.filter(wave => wave.y < 210);
    paint();
    if (hull > 0) frame = requestAnimationFrame(tick);
    else {
      running = false;
      frame = null;
      play.textContent = 'Play again';
      play.disabled = false;
      message.textContent = `Run over. You collected ${score} ${score === 1 ? 'beacon' : 'beacons'}.`;
    }
  }

  function steer(delta) {
    lane = Math.max(0, Math.min(2, lane + delta));
    paint();
  }
  element.addEventListener('keydown', event => {
    if (!running || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    steer(event.key === 'ArrowLeft' ? -1 : 1);
  });
  element.querySelectorAll('[data-move]').forEach(button=>{
    button.addEventListener('click',()=>steer(Number(button.dataset.move)));
  });
  play.addEventListener('click',()=>{
    if (!ctx || running) return;
    lane = 1;
    score = 0;
    hull = 3;
    previous = null;
    spawnIn = 0;
    waves = [];
    running = true;
    play.disabled = true;
    message.textContent = 'Use the arrow keys or the buttons to steer.';
    showScore();
    canvas.focus();
    frame = requestAnimationFrame(tick);
  });
  if (ctx) paint();
  else {
    play.disabled = true;
    element.querySelectorAll('[data-move]').forEach(button=>button.disabled=true);
    message.textContent = 'The arcade game is unavailable on this device.';
  }
  return {
    element,
    dispose() {
      if (frame !== null) cancelAnimationFrame(frame);
      running = false;
    }
  };
}
