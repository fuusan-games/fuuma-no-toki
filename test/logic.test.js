'use strict';
var test = require('node:test');
var assert = require('node:assert/strict');
var S = require('../logic.js');

function lockPiles(G) {
  G.piles = [
    { d: 'up', t: 99, n: 20 },
    { d: 'up', t: 98, n: 20 },
    { d: 'down', t: 2, n: 20 },
    { d: 'down', t: 3, n: 20 }
  ];
}

function unplayableCards(n) {
  var out = [];
  for (var c = 40; out.length < n && c <= 80; c++) out.push(c);
  return out;
}

function setRemaining(G, cards) {
  G.pids.forEach(function (p) { G.hands[p] = []; });
  G.deck = [];
  G.played = 0;
  G.phase = 'play';
  G.end = null;
  var pid = S.currentPid(G);
  G.hands[pid] = cards.slice();
}

function stuckWith(left) {
  var G = S.newGame([1], { rng: S.rngFrom(1), startIdx: 0 });
  lockPiles(G);
  setRemaining(G, unplayableCards(left));
  S.checkStuck(G);
  return G;
}

test('outcome: 0 perfect, 1-10 seal, 11+ revive', function () {
  assert.deepEqual(S.outcome(0), { won: true, kind: 'perfect', left: 0 });
  assert.equal(S.outcome(1).kind, 'seal');
  assert.equal(S.outcome(10).kind, 'seal');
  assert.equal(S.outcome(11).kind, 'revive');
  assert.equal(S.rating(0).label, '完全封印');
  assert.equal(S.rating(1).label, '封印');
  assert.equal(S.rating(10).label, '封印');
  assert.equal(S.rating(11).label, '悪魔復活');
});

test('remaining 0 is 完全封印', function () {
  var G = S.newGame([1], { rng: S.rngFrom(2), startIdx: 0 });
  G.deck = [];
  G.hands[1] = [5];
  G.played = 0;
  var ev = S.play(G, 1, 5, 0);
  assert.equal(S.remaining(G), 0);
  assert.equal(G.phase, 'won');
  assert.equal(G.end.won, true);
  assert.equal(G.end.kind, 'perfect');
  assert.equal(G.end.left, 0);
  assert.equal(ev.card, 5);
});

test('stuck with 1 remaining is 封印 clear', function () {
  var G = stuckWith(1);
  assert.equal(S.remaining(G), 1);
  assert.equal(G.phase, 'won');
  assert.equal(G.end.won, true);
  assert.equal(G.end.kind, 'seal');
  assert.equal(G.end.left, 1);
});

test('stuck with 10 remaining is 封印 clear', function () {
  var G = stuckWith(10);
  assert.equal(S.remaining(G), 10);
  assert.equal(G.phase, 'won');
  assert.equal(G.end.won, true);
  assert.equal(G.end.kind, 'seal');
  assert.equal(G.end.left, 10);
});

test('stuck with 11 remaining is 悪魔復活', function () {
  var G = stuckWith(11);
  assert.equal(S.remaining(G), 11);
  assert.equal(G.phase, 'lost');
  assert.equal(G.end.won, false);
  assert.equal(G.end.kind, 'revive');
  assert.equal(G.end.left, 11);
});

test('reaching 10 remaining does not end the game if a play is still possible', function () {
  var G = S.newGame([1], { rng: S.rngFrom(3), startIdx: 0 });
  var keep = [];
  G.hands[1].concat(G.deck).forEach(function (c) { if (keep.length < 10) keep.push(c); });
  G.hands[1] = keep.slice(0, 8).sort(function (a, b) { return a - b; });
  G.deck = keep.slice(8);
  G.played = 0;
  G.phase = 'play';
  G.end = null;
  assert.equal(S.remaining(G), 10);
  S.checkStuck(G);
  assert.equal(G.phase, 'play');
  assert.equal(G.end, null);
  var moves = S.legalMoves(G, 1);
  assert.ok(moves.length > 0);
  S.play(G, 1, moves[0].card, moves[0].pile);
  assert.equal(S.remaining(G), 9);
  assert.equal(G.phase, 'play');
});

test('skipTurn uses the same 3-way outcome', function () {
  var G = S.newGame([1, 2], { rng: S.rngFrom(4), startIdx: 0 });
  lockPiles(G);
  var stuck = unplayableCards(10);
  G.hands[1] = stuck.slice(0, 6);
  G.hands[2] = stuck.slice(6);
  G.deck = [];
  G.played = 0;
  G.phase = 'play';
  G.end = null;
  assert.equal(S.remaining(G), 10);
  S.skipTurn(G);
  assert.equal(G.phase, 'won');
  assert.equal(G.end.kind, 'seal');
  assert.equal(G.end.left, 10);
});
