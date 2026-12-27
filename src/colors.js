'use strict';
/* Colours live in the diagram text as Mermaid comments, so the text stays valid Mermaid everywhere:
     %% color Alice blue     a participant, anywhere in the text
     %% color: red           the message or note on the next line */
(function () {
  const COLORS = {
    red: ['#ffe3e3', '#c92a2a'], orange: ['#ffe8cc', '#d9480f'], yellow: ['#fff3bf', '#a66b00'], green: ['#d3f9d8', '#2b8a3e'],
    teal: ['#c3fae8', '#087f5b'], blue: ['#d0ebff', '#1864ab'], violet: ['#e5dbff', '#5f3dc4'], grey: ['#e9ecef', '#495057'],
  };
  const PARTICIPANT = /^\s*%%\s*color\s+(?!:)(.+?)\s+([a-z]+)\s*$/;
  const NEXT = /^\s*%%\s*color\s*:\s*([a-z]+)\s*$/;
  const KEYWORD = /^\s*(note|title|acctitle|accdescr|participant|actor|box|loop|alt|else|opt|par|and|critical|option|break|rect|end|activate|deactivate|autonumber|create|destroy|link|links|properties|details)\b/i;
  const ARROW = /(<<)?-{1,2}(>{1,2}|x|\)|\|?[\\/]{1,2})|[\\/]{1,2}\|?-{1,2}/;

  /* Line numbers of the messages and notes, in the order Mermaid draws them. */
  function statements(source) {
    const found = { message: [], note: [] };
    let described = false;
    source.split('\n').forEach((line, i) => {
      if (described) { if (line.includes('}')) described = false; return; }
      if (/^\s*accDescr\s*\{/i.test(line)) { described = !line.includes('}'); return; }
      if (/^\s*%%/.test(line)) return;
      if (/^\s*note\s+(over|left of|right of)\b/i.test(line)) found.note.push(i);
      else if (!KEYWORD.test(line) && line.includes(':') && ARROW.test(line.slice(0, line.indexOf(':')))) found.message.push(i);
    });
    return found;
  }

  function read(source) {
    const lines = source.split('\n');
    const participants = new Map();
    for (const line of lines) {
      const m = PARTICIPANT.exec(line);
      if (m && Object.hasOwn(COLORS, m[2])) participants.set(m[1], m[2]);
    }
    const found = statements(source);
    const above = (i) => {
      const m = i > 0 && NEXT.exec(lines[i - 1]);
      return m && Object.hasOwn(COLORS, m[1]) ? m[1] : null;
    };
    return { participants, message: found.message.map(above), note: found.note.map(above) };
  }

  /* color null removes it */
  function setParticipant(source, id, color) {
    const lines = source.split('\n').filter((line) => PARTICIPANT.exec(line)?.[1] !== id);
    if (color) {
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
      lines.push(`%% color ${id} ${color}`);
    }
    return lines.join('\n');
  }

  function setStatement(source, kind, index, color) {
    const at = statements(source)[kind][index];
    if (at === undefined) return source;
    const lines = source.split('\n');
    const had = at > 0 && NEXT.test(lines[at - 1]);
    const indent = /^\s*/.exec(lines[at])[0];
    lines.splice(had ? at - 1 : at, had ? 1 : 0, ...(color ? [`${indent}%% color: ${color}`] : []));
    return lines.join('\n');
  }

  const api = { COLORS, statements, read, setParticipant, setStatement };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.MSC = api;
})();
