import { DB } from './db.js';
import { getSettings, saveSettings, ensureSubjects, renameSubject } from './settingsStore.js';
import { getProfile, saveProfile, recordFormatResult } from './profile.js';
import { importFile, listDocuments, deleteDocument, runOcrForPage, coverageFor } from './materials.js';
import { generateCardSuggestions, saveSuggestions, createManualCard, confirmCard, updateCard, deleteCard, cardsForSubject, confirmedCardsDue } from './cards.js';
import { nextReview, masteryLevel } from './srs.js';
import { explainSimple, explainSimpler } from './explain.js';
import { buildWeekPlan, estimateOnTrack } from './plan.js';
import { downloadExport, downloadCsvSummary, importFromFile } from './exportImport.js';
import { installDemoData, removeDemoData } from './demoData.js';
import * as folderSync from './folderSync.js';
import { installRealContent } from './realContent.js';

const app = document.getElementById('app');
let state = { subjects: [], settings: null, profile: null, notice: null };

async function init() {
  state.settings = await getSettings();
  state.subjects = await ensureSubjects();
  await installRealContent(state.subjects);
  state.profile = await getProfile();
  applyFontSize();

  if (!state.profile.done) {
    location.hash = '#/onboarding';
  }
  window.addEventListener('hashchange', render);
  render();
  runSilentFolderSync();
}

// Läuft beim Öffnen der App im Hintergrund: ist ein Material-Ordner verknüpft und
// die Zugriffserlaubnis noch gültig (kein Klick nötig), werden neue/geänderte
// Dateien automatisch importiert — ohne den Nutzer zu unterbrechen.
async function runSilentFolderSync() {
  try {
    const link = await folderSync.getLink();
    if (!link) return;
    const result = await folderSync.scanFolder(state.subjects);
    if (result.needsPermission) {
      state.notice = 'Der verknüpfte Material-Ordner braucht erneut deine Erlaubnis — in den Einstellungen nachholen.';
    } else if (result.imported || result.updated) {
      const parts = [];
      if (result.imported) parts.push(`${result.imported} neu`);
      if (result.updated) parts.push(`${result.updated} aktualisiert`);
      state.notice = `Material-Ordner synchronisiert: ${parts.join(', ')}.`;
    }
    if (result.unmappedFolders && result.unmappedFolders.length) {
      state.notice = (state.notice ? state.notice + ' ' : '') + 'Es gibt neue Unterordner, die noch keinem Fach zugeordnet sind — siehe Einstellungen.';
    }
    if (state.notice) render();
  } catch (err) {
    console.error('Ordner-Sync fehlgeschlagen', err);
  }
}

function applyFontSize() {
  document.documentElement.style.fontSize = state.settings.fontSize === 'gross' ? '19px' : '16px';
}

function route() {
  const hash = location.hash.replace(/^#\//, '') || '';
  const parts = hash.split('/').filter(Boolean);
  return parts;
}

async function render() {
  const parts = route();
  if (parts[0] === 'onboarding') await renderOnboarding();
  else if (parts[0] === 'fach' && parts[1]) await renderSubject(parts[1]);
  else if (parts[0] === 'lernen' && parts[1]) await renderLearning(parts[1]);
  else if (parts[0] === 'plan') await renderPlan();
  else if (parts[0] === 'einstellungen') await renderSettings();
  else await renderHome();

  if (state.notice) {
    app.insertAdjacentHTML('afterbegin', `<div class="banner" id="app-notice">${escapeHtml(state.notice)} <button id="notice-close" aria-label="Schließen">✕</button></div>`);
    document.getElementById('notice-close')?.addEventListener('click', () => {
      document.getElementById('app-notice')?.remove();
    });
    state.notice = null;
  }
}

function nav() {
  return `<nav class="topnav">
    <a href="#/">Start</a>
    <a href="#/plan">Lernplan</a>
    <a href="#/einstellungen">Einstellungen</a>
  </nav>`;
}

// ---------- ONBOARDING ----------
function renderOnboarding() {
  app.innerHTML = `
  ${nav()}
  <section class="card">
    <h1>Kurze Standortbestimmung</h1>
    <p>Das hilft, deinen Lernplan realistisch zu machen. Du kannst alles später in den Einstellungen ändern.</p>
    <form id="onb-form">
      <label>Wie viel Zeit hast du pro Lerntag (Minuten)?
        <input type="number" name="timePerDay" value="30" min="5" max="300" required />
      </label>
      <label>An welchen Tagen lernst du normalerweise?</label>
      <div class="days">
        ${['Mo','Di','Mi','Do','Fr','Sa','So'].map(d => `<label><input type="checkbox" name="days" value="${d}" ${['Mo','Di','Mi','Do','Fr'].includes(d)?'checked':''}/> ${d}</label>`).join('')}
      </div>
      <label>Ruhetag:
        <select name="restDay">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<option value="${d}" ${d==='So'?'selected':''}>${d}</option>`).join('')}</select>
      </label>
      <label>Zieltermin:
        <input type="date" name="targetDate" value="2027-08-31" required />
      </label>
      <button type="submit" class="primary">Los geht's</button>
    </form>
  </section>`;

  document.getElementById('onb-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const days = fd.getAll('days');
    state.profile = await saveProfile({
      ...state.profile,
      timePerDayMinutes: Number(fd.get('timePerDay')),
      timePerWeekMinutes: Number(fd.get('timePerDay')) * days.length,
      learningDays: days,
      restDay: fd.get('restDay'),
      targetDate: fd.get('targetDate'),
      done: true,
    });
    state.settings.targetDate = fd.get('targetDate');
    await saveSettings(state.settings);
    location.hash = '#/';
  });
}

// ---------- HOME ----------
async function renderHome() {
  const cards = await DB.getAll('cards');
  const confirmed = cards.filter((c) => c.confirmed);
  const today = new Date().toISOString().slice(0, 10);
  const due = confirmed.filter((c) => c.dueDate <= today);
  const unconfirmed = cards.filter((c) => !c.confirmed);
  const track = await estimateOnTrack();

  const subjectRows = await Promise.all(state.subjects.map(async (s) => {
    const sCards = cards.filter((c) => c.subjectId === s.id && c.confirmed);
    const mastered = await Promise.all(sCards.map(async (c) => {
      const reviews = await DB.getAllByIndex('reviews', 'cardId', c.id);
      return masteryLevel(c, reviews) === 'sicher beherrscht';
    }));
    const masteredCount = mastered.filter(Boolean).length;
    return `<li><a href="#/fach/${s.id}"><strong>${s.name}</strong></a> — ${sCards.length} Karten, ${masteredCount} sicher beherrscht</li>`;
  }));

  app.innerHTML = `
  ${nav()}
  <section class="card">
    <h1>Meine Schule</h1>
    <p>Zieltermin: ${state.profile.targetDate} · noch ${track.daysLeft} Tage</p>
    ${!track.onTrack ? `<p class="warning">⚠️ ${track.suggestion}</p>` : `<p class="ok">✅ Pensum passt grob zum Zieltermin.</p>`}
  </section>
  <section class="card">
    <h2>Heute</h2>
    <p>${due.length} fällige Wiederholungen · ${unconfirmed.length} unbestätigte Kartenvorschläge</p>
    <a class="button" href="#/lernen/alle">Jetzt lernen</a>
  </section>
  <section class="card">
    <h2>Fächer</h2>
    <ul class="list">${subjectRows.join('')}</ul>
  </section>`;
}

// ---------- SUBJECT ----------
async function renderSubject(subjectId) {
  const subject = state.subjects.find((s) => s.id === subjectId);
  const documents = await listDocuments(subjectId);
  const cards = await cardsForSubject(subjectId);
  const unconfirmed = cards.filter((c) => !c.confirmed);

  const docRows = await Promise.all(documents.map(async (d) => {
    const cov = await coverageFor(d);
    const needsOcr = d.pages.some((p) => p.needsOcr);
    return `<li class="doc-row" data-doc="${d.id}">
      <div><strong>${d.filename}</strong> ${d.demo ? '<span class="tag">Demo</span>' : ''}</div>
      <div class="muted">Thema: ${d.topic} · Status: ${d.status} · Seiten: ${d.pages.length} · Abdeckung: ${cov.covered}/${cov.total} Seiten (${cov.cardCount} Karten)</div>
      ${needsOcr ? '<div class="warning">Texterkennung nötig für mind. eine Seite.</div>' : ''}
      <div class="row-actions">
        <button data-action="gen" data-doc="${d.id}">Kartenvorschläge erzeugen</button>
        ${needsOcr ? `<button data-action="ocr" data-doc="${d.id}">Texterkennung starten</button>` : ''}
        <button data-action="del-doc" data-doc="${d.id}">Löschen</button>
      </div>
    </li>`;
  }));

  const suggestionRows = unconfirmed.map((c) => `
    <li class="card-row" data-card="${c.id}">
      <div class="muted">${c.type} ${c.frontIsReworded ? '· Frage umformuliert' : ''} · Quelle: Seite/Folie ${c.sourcePage ?? '-'}</div>
      <div><strong>${escapeHtml(c.front)}</strong></div>
      <div>${escapeHtml(c.back)}</div>
      <div class="row-actions">
        <button data-action="confirm" data-card="${c.id}">Bestätigen</button>
        <button data-action="edit" data-card="${c.id}">Bearbeiten</button>
        <button data-action="del-card" data-card="${c.id}">Löschen</button>
        <button data-action="unclear" data-card="${c.id}">Als unklar markieren</button>
      </div>
    </li>`).join('');

  app.innerHTML = `
  ${nav()}
  <section class="card">
    <h1>${subject.name}</h1>
    <input type="file" id="file-input" multiple accept=".txt,.pdf,.docx,.pptx,.png,.jpg,.jpeg" />
    <input type="text" id="topic-input" placeholder="Thema (optional)" />
    <p class="hint">PDF/Word/PowerPoint/Bild/Text werden unterstützt. Originaldateien bleiben unverändert.</p>
  </section>
  <section class="card">
    <h2>Unterlagen</h2>
    <ul class="list">${docRows.join('') || '<li class="muted">Noch keine Unterlagen importiert.</li>'}</ul>
  </section>
  <section class="card">
    <h2>Unbestätigte Kartenvorschläge (${unconfirmed.length})</h2>
    <ul class="list">${suggestionRows || '<li class="muted">Keine offenen Vorschläge.</li>'}</ul>
  </section>
  <section class="card">
    <h2>Manuelle Karte anlegen</h2>
    <form id="manual-form">
      <input name="front" placeholder="Frage / Vorderseite" required />
      <input name="back" placeholder="Antwort / Rückseite" required />
      <button type="submit">Hinzufügen</button>
    </form>
  </section>
  <a class="button" href="#/lernen/${subjectId}">Dieses Fach lernen</a>
  `;

  document.getElementById('file-input').addEventListener('change', async (e) => {
    const topic = document.getElementById('topic-input').value;
    for (const file of e.target.files) {
      await importFile(file, subjectId, topic);
    }
    renderSubject(subjectId);
  });

  document.getElementById('manual-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await createManualCard({ subjectId, front: fd.get('front'), back: fd.get('back') });
    renderSubject(subjectId);
  });

  app.querySelectorAll('[data-action]').forEach((btn) => btn.addEventListener('click', async () => {
    const action = btn.dataset.action;
    if (action === 'gen') {
      const doc = documents.find((d) => d.id === btn.dataset.doc);
      let all = [];
      for (const page of doc.pages) all = all.concat(generateCardSuggestions(doc, page));
      await saveSuggestions(all);
      renderSubject(subjectId);
    } else if (action === 'ocr') {
      const doc = documents.find((d) => d.id === btn.dataset.doc);
      for (const page of doc.pages.filter((p) => p.needsOcr)) {
        btn.textContent = 'Erkenne Text…';
        await runOcrForPage(doc, page.index);
      }
      renderSubject(subjectId);
    } else if (action === 'del-doc') {
      if (confirm('Unterlage und zugehörige Karten wirklich löschen?')) {
        await deleteDocument(btn.dataset.doc);
        renderSubject(subjectId);
      }
    } else if (action === 'confirm') {
      await confirmCard(btn.dataset.card);
      renderSubject(subjectId);
    } else if (action === 'del-card') {
      await deleteCard(btn.dataset.card);
      renderSubject(subjectId);
    } else if (action === 'unclear') {
      await updateCard(btn.dataset.card, { unclear: true });
      alert('Karte als unklar markiert — bitte prüfen/bearbeiten.');
      renderSubject(subjectId);
    } else if (action === 'edit') {
      const card = cards.find((c) => c.id === btn.dataset.card);
      const front = prompt('Frage:', card.front);
      if (front === null) return;
      const back = prompt('Antwort:', card.back);
      if (back === null) return;
      await updateCard(card.id, { front, back });
      renderSubject(subjectId);
    }
  }));
}

// ---------- LEARNING SESSION ----------
async function renderLearning(subjectId) {
  const subjectIds = subjectId === 'alle' ? state.subjects.map((s) => s.id) : [subjectId];
  const due = await confirmedCardsDue(subjectIds);
  if (due.length === 0) {
    app.innerHTML = `${nav()}<section class="card"><h1>Keine fälligen Wiederholungen</h1><p>Schau später wieder vorbei, oder lege neue Karten an.</p></section>`;
    return;
  }
  const card = due[Math.floor(Math.random() * due.length)];
  app.innerHTML = `
  ${nav()}
  <section class="card">
    <p class="muted">Noch ${due.length} fällig · Fach: ${state.subjects.find(s=>s.id===card.subjectId)?.name ?? ''} · Quelle: Seite/Folie ${card.sourcePage ?? '-'}</p>
    <h2>${escapeHtml(card.front)}</h2>
    <button id="show-answer">Antwort zeigen</button>
    <div id="answer-area" hidden>
      <p class="answer">${escapeHtml(card.back)}</p>
      <div class="explain-buttons">
        <button data-explain="1">Erklär es ganz einfach</button>
        <button data-explain="2">Erklär es noch einfacher</button>
      </div>
      <div id="explain-output"></div>
      <div class="result-buttons">
        <button data-result="falsch">Falsch</button>
        <button data-result="teilweise">Teilweise richtig</button>
        <button data-result="unsicher">Gewusst, aber unsicher</button>
        <button data-result="richtig">Richtig</button>
        <button data-result="sicher">Sicher gewusst</button>
      </div>
    </div>
  </section>`;

  document.getElementById('show-answer').addEventListener('click', () => {
    document.getElementById('answer-area').hidden = false;
  });

  app.querySelectorAll('[data-explain]').forEach((btn) => btn.addEventListener('click', () => {
    const out = document.getElementById('explain-output');
    const result = btn.dataset.explain === '1' ? explainSimple(card) : explainSimpler(card);
    out.innerHTML = `<div class="explain-box"><em>${result.source}</em><p>${escapeHtml(result.text || (result.steps || []).join(' → '))}</p>${result.followUpQuestion ? `<p class="muted">${result.followUpQuestion}</p>` : ''}</div>`;
  }));

  app.querySelectorAll('[data-result]').forEach((btn) => btn.addEventListener('click', async () => {
    const result = btn.dataset.result;
    const update = nextReview(card, result);
    await updateCard(card.id, update);
    await DB.put('reviews', { id: `${card.id}-${Date.now()}`, cardId: card.id, timestamp: new Date().toISOString(), result });
    await recordFormatResult(card.type, result === 'richtig' || result === 'sicher');
    renderLearning(subjectId);
  }));
}

// ---------- PLAN ----------
async function renderPlan() {
  const week = await buildWeekPlan();
  const track = await estimateOnTrack();
  app.innerHTML = `
  ${nav()}
  <section class="card">
    <h1>Lernplan</h1>
    <p>Zieltermin: ${state.profile.targetDate} · noch ${track.daysLeft} Tage</p>
    ${!track.onTrack ? `<p class="warning">⚠️ ${track.suggestion}</p>` : `<p class="ok">✅ Im Plan.</p>`}
  </section>
  <section class="card">
    <h2>Diese Woche</h2>
    <table class="plan-table">
      <tr><th>Tag</th><th>Datum</th><th>Ziel</th><th>Minuten</th></tr>
      ${week.map(d => `<tr class="${d.isRest ? 'rest' : ''}"><td>${d.dayName}</td><td>${d.date}</td><td>${d.goal}</td><td>${d.minutes}</td></tr>`).join('')}
    </table>
  </section>`;
}

// ---------- SETTINGS ----------
async function renderSettings() {
  app.innerHTML = `
  ${nav()}
  <section class="card">
    <h1>Einstellungen</h1>
    <form id="settings-form">
      <h3>Fachnamen</h3>
      ${state.subjects.map((s, i) => `<label>Fach ${i+1}: <input name="subject-${s.id}" value="${s.name}" /></label>`).join('')}
      <h3>Zieltermin & Lernzeit</h3>
      <label>Zieltermin: <input type="date" name="targetDate" value="${state.profile.targetDate}" /></label>
      <label>Minuten pro Lerntag: <input type="number" name="timePerDay" value="${state.profile.timePerDayMinutes}" min="5" max="300" /></label>
      <h3>Darstellung</h3>
      <label>Schriftgröße:
        <select name="fontSize">
          <option value="normal" ${state.settings.fontSize==='normal'?'selected':''}>Normal</option>
          <option value="gross" ${state.settings.fontSize==='gross'?'selected':''}>Groß</option>
        </select>
      </label>
      <h3>Optionale Funktionen</h3>
      <label><input type="checkbox" name="ocrEnabled" ${state.settings.ocrEnabled?'checked':''}/> Texterkennung (OCR) aktiv</label>
      <label><input type="checkbox" name="aiEnabled" ${state.settings.aiEnabled?'checked':''}/> KI-Erklärungen aktivieren (sendet Daten erst nach Auswahl eines Anbieters — standardmäßig keine Verbindung)</label>
      <button type="submit" class="primary">Speichern</button>
    </form>
  </section>
  <section class="card">
    <h2>Daten</h2>
    <button id="export-json">Vollständigen Export herunterladen (JSON)</button>
    <button id="export-csv">Karten-Übersicht als CSV</button>
    <label class="file-label">Export importieren <input type="file" id="import-input" accept=".json" /></label>
    <hr/>
    <button id="install-demo">Demo-Daten einrichten</button>
    <button id="remove-demo">Demo-Daten entfernen</button>
  </section>
  <section class="card">
    <h2>Datenschutz</h2>
    <p>Alle Daten werden lokal in diesem Browser gespeichert (IndexedDB). Es werden keine Unterlagen an externe Dienste gesendet, solange KI-Funktionen deaktiviert sind. Laufende Kosten: keine — die App benötigt kein Abo und keinen Server.</p>
  </section>
  <section class="card">
    <h2>Material-Ordner verknüpfen</h2>
    <div id="folder-sync-area">Lade…</div>
  </section>`;

  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    for (const s of state.subjects) {
      const name = fd.get(`subject-${s.id}`);
      if (name && name !== s.name) await renameSubject(s.id, name);
    }
    state.settings.fontSize = fd.get('fontSize');
    state.settings.ocrEnabled = fd.get('ocrEnabled') === 'on';
    state.settings.aiEnabled = fd.get('aiEnabled') === 'on';
    await saveSettings(state.settings);
    state.profile.targetDate = fd.get('targetDate');
    state.profile.timePerDayMinutes = Number(fd.get('timePerDay'));
    await saveProfile(state.profile);
    state.subjects = await DB.getAll('subjects');
    applyFontSize();
    alert('Gespeichert.');
    renderSettings();
  });

  document.getElementById('export-json').addEventListener('click', downloadExport);
  document.getElementById('export-csv').addEventListener('click', downloadCsvSummary);
  document.getElementById('import-input').addEventListener('change', async (e) => {
    if (e.target.files[0]) {
      await importFromFile(e.target.files[0]);
      alert('Import abgeschlossen.');
      location.reload();
    }
  });
  document.getElementById('install-demo').addEventListener('click', async () => { await installDemoData(); alert('Demo-Daten eingerichtet.'); });
  document.getElementById('remove-demo').addEventListener('click', async () => { await removeDemoData(); alert('Demo-Daten entfernt.'); });

  await renderFolderSyncArea();
}

async function renderFolderSyncArea() {
  const area = document.getElementById('folder-sync-area');
  if (!area) return;

  if (!folderSync.isSupported()) {
    area.innerHTML = `<p class="muted">Diese Funktion benötigt Chrome oder Edge auf dem Computer. Auf dem Handy oder in anderen Browsern bitte weiterhin über "Unterlagen" im jeweiligen Fach hochladen.</p>`;
    return;
  }

  const link = await folderSync.getLink();
  if (!link) {
    area.innerHTML = `
      <p>Verknüpfe einen Ordner auf deinem Computer (z. B. deinen Ordner "Schule"). Darin erwartet die App pro Fach einen Unterordner mit genau dem Namen des Fachs (siehe oben). Neue oder geänderte Dateien darin werden beim Öffnen der App automatisch importiert.</p>
      <button id="link-folder" class="primary">Ordner verknüpfen</button>`;
    document.getElementById('link-folder').addEventListener('click', async () => {
      try {
        await folderSync.linkFolder();
        const result = await folderSync.scanFolder(state.subjects);
        await reportSyncResult(result);
      } catch (err) {
        if (err?.name !== 'AbortError') console.error(err);
      }
      renderFolderSyncArea();
    });
    return;
  }

  const granted = await folderSync.hasSilentPermission(link.handle);
  const lastSync = link.lastSync ? new Date(link.lastSync).toLocaleString('de-CH') : 'noch nie';
  const unmapped = link.lastUnmapped || [];

  area.innerHTML = `
    <p>Verknüpfter Ordner: <strong>${escapeHtml(link.handle.name)}</strong> · Letzter Abgleich: ${lastSync}</p>
    ${!granted ? '<p class="warning">⚠️ Zugriff wurde vom Browser zurückgesetzt (z. B. nach Neustart). Bitte erneut erlauben.</p>' : ''}
    ${unmapped.length ? `
      <div class="card" style="padding:0.75rem;">
        <p><strong>Neue Unterordner ohne Fach-Zuordnung:</strong></p>
        ${unmapped.map((name, i) => `
          <label>"${escapeHtml(name)}" gehört zu:
            <select data-unmapped="${escapeHtml(name)}">
              <option value="">— auswählen —</option>
              ${state.subjects.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}
              <option value="__ignore__">Diesen Ordner ignorieren</option>
            </select>
          </label>`).join('')}
        <button id="apply-mapping">Zuordnen & synchronisieren</button>
      </div>` : ''}
    <div class="row-actions">
      ${!granted ? '<button id="grant-folder-access" class="primary">Zugriff erneut erlauben</button>' : '<button id="sync-folder-now" class="primary">Jetzt synchronisieren</button>'}
      <button id="unlink-folder">Ordner trennen</button>
    </div>`;

  document.getElementById('sync-folder-now')?.addEventListener('click', async (e) => {
    e.target.textContent = 'Synchronisiere…';
    const result = await folderSync.scanFolder(state.subjects);
    await reportSyncResult(result);
    renderFolderSyncArea();
  });
  document.getElementById('grant-folder-access')?.addEventListener('click', async () => {
    const ok = await folderSync.requestPermission(link.handle);
    if (ok) {
      const result = await folderSync.scanFolder(state.subjects);
      await reportSyncResult(result);
    } else {
      alert('Zugriff wurde nicht erteilt.');
    }
    renderFolderSyncArea();
  });
  document.getElementById('unlink-folder')?.addEventListener('click', async () => {
    if (confirm('Ordner-Verknüpfung wirklich entfernen? Bereits importierte Unterlagen bleiben erhalten.')) {
      await folderSync.unlinkFolder();
      renderFolderSyncArea();
    }
  });
  document.getElementById('apply-mapping')?.addEventListener('click', async () => {
    const selects = area.querySelectorAll('[data-unmapped]');
    for (const sel of selects) {
      if (sel.value) await folderSync.setMapping(sel.dataset.unmapped, sel.value);
    }
    const result = await folderSync.scanFolder(state.subjects);
    await reportSyncResult(result);
    renderFolderSyncArea();
  });
}

async function reportSyncResult(result) {
  if (!result) return;
  const parts = [];
  if (result.imported) parts.push(`${result.imported} neue Datei(en) importiert`);
  if (result.updated) parts.push(`${result.updated} aktualisiert`);
  if (!parts.length && !result.unmappedFolders?.length) parts.push('Keine neuen Dateien gefunden.');
  if (result.unmappedFolders && result.unmappedFolders.length) {
    parts.push(`${result.unmappedFolders.length} Unterordner brauchen noch eine Fach-Zuordnung (siehe oben).`);
  }
  alert(parts.join(' '));
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
