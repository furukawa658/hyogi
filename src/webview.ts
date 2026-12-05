export function getMonitorHtml(nonce: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Hyogi Council Monitor</title>
  <style>
    :root { color-scheme: light dark; --hyogi-amber:#f2c14e; --hyogi-cyan:#4ed6d0; --hyogi-red:#e56b6f; --hyogi-green:#67c587; }
    * { box-sizing: border-box; }
    body { margin:0; padding:16px; background:var(--vscode-editor-background); color:var(--vscode-foreground); font:13px/1.5 var(--vscode-font-family); }
    header { display:flex; align-items:center; justify-content:space-between; gap:12px; border-bottom:1px solid var(--vscode-panel-border); padding-bottom:12px; margin-bottom:14px; }
    h1 { font-size:16px; line-height:1.2; letter-spacing:0; margin:0; }
    .subtitle { margin:3px 0 0; color:var(--vscode-descriptionForeground); font-size:12px; }
    .actions { display:flex; gap:6px; }
    button { border:1px solid var(--vscode-button-border,transparent); background:var(--vscode-button-background); color:var(--vscode-button-foreground); padding:5px 9px; min-height:28px; cursor:pointer; }
    button.secondary { background:var(--vscode-button-secondaryBackground); color:var(--vscode-button-secondaryForeground); }
    button:disabled { opacity:.45; cursor:default; }
    #status { border-left:3px solid var(--hyogi-amber); background:color-mix(in srgb,var(--vscode-editorWidget-background) 88%,var(--hyogi-amber)); padding:8px 10px; margin-bottom:12px; }
    #models { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin-bottom:12px; }
    .model { border-top:2px solid var(--vscode-focusBorder); padding-top:6px; min-width:0; }
    .model strong,.model span { display:block; overflow-wrap:anywhere; }
    .model span { color:var(--vscode-descriptionForeground); font-size:11px; }
    #log { display:flex; flex-direction:column; gap:10px; }
    .turn { border-left:3px solid var(--vscode-focusBorder); background:var(--vscode-editorWidget-background); padding:9px 11px; }
    .turn[data-speaker="Architect"] { border-left-color:var(--hyogi-cyan); }
    .turn[data-speaker="Critic"] { border-left-color:var(--hyogi-red); }
    .turn[data-speaker="Facilitator"] { border-left-color:var(--hyogi-green); }
    .turn h2 { margin:0 0 5px; font-size:13px; letter-spacing:0; }
    .turn .role { color:var(--vscode-descriptionForeground); font-weight:400; margin-left:5px; }
    .turn p { white-space:pre-wrap; overflow-wrap:anywhere; margin:0; }
    #decision { border:1px solid var(--vscode-panel-border); border-left:3px solid var(--hyogi-green); padding:10px 11px; margin-top:4px; }
    #decision h2 { margin:0 0 6px; font-size:13px; }
    #decision p { margin:0 0 8px; }
    #decision ol,#decision ul { margin:4px 0 0; padding-left:22px; }
    .error { color:var(--vscode-errorForeground); border-left:3px solid var(--vscode-errorForeground); padding:8px 10px; }
    .empty { color:var(--vscode-descriptionForeground); text-align:center; padding:36px 12px; border:1px dashed var(--vscode-panel-border); }
    @media (max-width:560px) { header { align-items:flex-start; flex-direction:column; } #models { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <header>
    <div><h1>Hyogi Council</h1><p class="subtitle">Autonomous deliberation monitor</p></div>
    <div class="actions">
      <button id="rules" class="secondary" type="button">Initialize rules</button>
      <button id="export" class="secondary" type="button" disabled>Export ADR</button>
    </div>
  </header>
  <div id="status">Waiting for a coding agent to convene the council.</div>
  <section id="models" hidden></section>
  <main id="log"><div class="empty">No deliberation is running.</div></main>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const status = document.getElementById('status');
    const models = document.getElementById('models');
    const log = document.getElementById('log');
    const exportButton = document.getElementById('export');
    const rulesButton = document.getElementById('rules');
    const activeTurns = new Map();

    rulesButton.addEventListener('click', () => vscode.postMessage({ type: 'initRules' }));
    exportButton.addEventListener('click', () => vscode.postMessage({ type: 'exportAdr' }));

    window.addEventListener('message', ({ data: event }) => {
      if (event.type === 'start') {
        log.replaceChildren();
        models.replaceChildren();
        models.hidden = true;
        exportButton.disabled = true;
        appendStatus('Council convened: ' + event.input.stuckReason);
      } else if (event.type === 'modelsAssigned') {
        models.hidden = false;
        for (const role of ['Architect', 'Critic', 'Facilitator']) {
          const cell = document.createElement('div');
          const label = document.createElement('strong');
          const value = document.createElement('span');
          cell.className = 'model'; label.textContent = role; value.textContent = event.assignment[role] || 'Unknown';
          cell.append(label, value); models.appendChild(cell);
        }
      } else if (event.type === 'turnStart') {
        const card = document.createElement('article');
        const title = document.createElement('h2');
        const role = document.createElement('span');
        const body = document.createElement('p');
        card.className = 'turn'; card.dataset.speaker = event.speaker;
        title.textContent = event.speaker; role.className = 'role'; role.textContent = event.role;
        title.appendChild(role); card.append(title, body); log.appendChild(card); activeTurns.set(event.speaker, body);
        appendStatus(event.speaker + ' is deliberating.');
      } else if (event.type === 'turnChunk') {
        const body = activeTurns.get(event.speaker); if (body) body.textContent += event.chunk;
      } else if (event.type === 'turnEnd') {
        activeTurns.delete(event.speaker);
      } else if (event.type === 'complete') {
        renderDecision(event.result);
        exportButton.disabled = false;
        appendStatus('Council complete. The main agent received the decision, constraints, and next steps.');
      } else if (event.type === 'info') {
        appendStatus(event.text);
      } else if (event.type === 'error') {
        const box = document.createElement('div'); box.className = 'error'; box.textContent = event.text; log.appendChild(box);
        appendStatus('Deliberation failed.');
      } else if (event.type === 'idle') {
        if (!log.children.length) appendStatus('Waiting for the next council request.');
      }
    });

    function appendStatus(text) { status.textContent = text; }
    function appendList(title, values, ordered) {
      const block = document.createElement('section');
      const heading = document.createElement('h3'); heading.textContent = title;
      const list = document.createElement(ordered ? 'ol' : 'ul');
      for (const value of values) { const item = document.createElement('li'); item.textContent = value; list.appendChild(item); }
      block.append(heading, list); return block;
    }
    function renderDecision(result) {
      const section = document.createElement('section'); section.id = 'decision';
      const title = document.createElement('h2'); title.textContent = 'Decision';
      const decision = document.createElement('p'); decision.textContent = result.decision;
      const rationale = document.createElement('p'); rationale.textContent = result.rationale;
      section.append(title, decision, rationale);
      if (result.constraints.length) section.appendChild(appendList('Constraints', result.constraints, false));
      if (result.nextSteps.length) section.appendChild(appendList('Next steps', result.nextSteps, true));
      log.appendChild(section);
    }
    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
}
