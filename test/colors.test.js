'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { statements, read, setParticipant, setStatement } = require('../src/colors.js');

const SOURCE = `sequenceDiagram
    title: Not a message -> really
    participant A as API: v2
    A->>B: one
    %% color: red
    B-->>A: two
    A-xB: three
    A<<->>B: four
    A-)B: five
    Note over A,B: a -> b
    accDescr {
      x->y: not a message
    }
%% color A blue`;

test('finds messages and notes, not titles, comments or descriptions', () => {
  assert.deepEqual(statements(SOURCE), { message: [3, 5, 6, 7, 8], note: [9] });
});

test('reads colours', () => {
  const set = read(SOURCE);
  assert.deepEqual([...set.participants], [['A', 'blue']]);
  assert.deepEqual(set.message, [null, 'red', null, null, null]);
  assert.deepEqual(read('%% color A __proto__\n%% color: constructor\nA->>B: x').message, [null]);
});

test('sets, changes and removes colours without touching anything else', () => {
  let s = setStatement(SOURCE, 'message', 0, 'green');
  assert.match(s, /\n {4}%% color: green\n {4}A->>B: one\n/);
  s = setStatement(s, 'message', 0, 'teal');
  assert.equal(s.match(/color: /g).length, 2);
  assert.equal(setStatement(s, 'message', 0, null), SOURCE);
  s = setParticipant(SOURCE, 'A', 'grey');
  assert.deepEqual([...read(s).participants], [['A', 'grey']]);
  assert.ok(!setParticipant(s, 'A', null).includes('%% color A'));
  assert.equal(read(setParticipant(SOURCE, 'John Doe', 'red')).participants.get('John Doe'), 'red');
  assert.equal(setStatement(SOURCE, 'note', 9, 'red'), SOURCE);
});
