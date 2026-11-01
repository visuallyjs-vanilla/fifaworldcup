import '@visuallyjs/browser-ui/css/visuallyjs.css';
import './fifaworldcup.css';
import { newInstance, CircularLayout, LabelOverlay, ControlsComponent, BackgroundPlugin, GeneratedGridBackground, uuid } from '@visuallyjs/browser-ui';
import { WorldCupDatasource } from '@visuallyjs/open-football-worldcup-datasource';
import { FIFACountryCode } from './fifa-converter';
const datasource = new WorldCupDatasource({ year: 2026 });
const escape = (v: any) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const root = document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML = '<div class="vjs-fwc-app-container"><header class="vjs-fwc-header"><div class="vjs-fwc-header-title">FIFA World Cup 2026</div><nav class="vjs-fwc-header-nav"></nav></header><main class="vjs-fwc-main"><div class="vjs-fwc-main-body"></div><aside class="vjs-fwc-main-sidebar"></aside></main></div>';
const body = root.querySelector<HTMLElement>('.vjs-fwc-main-body')!, sidebar = root.querySelector<HTMLElement>('aside')!;
let view = 'group-stage', selectedTeam: any, selectedMatch: any, generation = 0;
let resources: any[] = [];
const teams = await datasource.getTeams();
const byName = new Map(teams.map(t => [t.name, t]));
function flagUrl(team: any) { const code = FIFACountryCode(team?.fifa_code || '')?.ISO2?.toLowerCase(); return code ? 'https://static.visuallyjs.com/img/flags/1x1/' + code + '.svg' : ''; }
function flag(team: any) { const code = FIFACountryCode(team?.fifa_code || '')?.ISO2?.toLowerCase(); return code ? `<img class="vjs-fwc-team-flag" src="https://static.visuallyjs.com/img/flags/1x1/${code}.svg" alt="${escape(team.name)}" style="width:100%;height:100%;object-fit:cover">` : escape(team?.fifa_code); }
function teamRow(name: string, score: any) { return `<div class="vjs-fwc-match-team-row" data-team="${escape(name)}"><div class="vjs-fwc-group-team">${flag(byName.get(name))}</div><span class="vjs-fwc-match-team-name">${escape(name)}</span><span class="vjs-fwc-match-team-score">${escape(score)}</span></div>`; }
function summary(m: any) { const score = m.score?.et || m.score?.ft || []; return `<div class="vjs-fwc-match-summary">${teamRow(m.team1, score[0])}${teamRow(m.team2, score[1])}${m.score?.p ? `<small>Penalties: ${m.score.p.join(' – ')}</small>` : ''}</div>`; }
const matchTemplate = '<div class="vjs-fwc-match-summary"><div class="vjs-fwc-match-team-row" data-team="{{team1}}"><div class="vjs-fwc-group-team"><img class="vjs-fwc-team-flag" src="{{flag1}}" alt="{{team1}}"/></div><span class="vjs-fwc-match-team-name">{{team1}}</span><b>{{score1}}</b></div><div class="vjs-fwc-match-team-row" data-team="{{team2}}"><div class="vjs-fwc-group-team"><img class="vjs-fwc-team-flag" src="{{flag2}}" alt="{{team2}}"/></div><span class="vjs-fwc-match-team-name">{{team2}}</span><b>{{score2}}</b></div><r-if test="penalties"><small>Penalties: {{penalties}}</small></r-if></div>';
function matchNode(m: any) { const score = m.score?.et || m.score?.ft || []; return { ...m, id: uuid(), flag1: flagUrl(byName.get(m.team1)), flag2: flagUrl(byName.get(m.team2)), score1: score[0], score2: score[1], penalties: m.score?.p?.join(' – ') || '' }; }
function empty(message: string) { return `<div class="vjs-fwc-empty-state"><div class="vjs-fwc-empty-text">${message}</div></div>`; }
async function selectTeam(team: any) { selectedTeam = team; selectedMatch = null; await showSidebar(); if (view === 'teams')
    await teamJourney(team); }
async function showSidebar() {
    const token = ++sidebarToken;
    sidebar.innerHTML = '';
    if (selectedMatch) {
        const m = selectedMatch, score = m.score?.et || m.score?.ft || [];
        const goals = [...(m.goals1 || []).map((g: any) => ({ ...g, side: 1 })), ...(m.goals2 || []).map((g: any) => ({ ...g, side: 2 }))].sort((a, b) => a.minute - b.minute);
        sidebar.innerHTML = `<section class="vjs-fwc-match-viewer"><header class="vjs-fwc-match-viewer-header"><div class="vjs-fwc-match-viewer-round">${escape(m.round || m.group)}</div><div class="vjs-fwc-match-viewer-meta">Match ${escape(m.num)}</div></header><div class="vjs-fwc-match-viewer-teams"><b>${escape(m.team1)}</b><strong>${score.map(escape).join(' – ')}</strong><b>${escape(m.team2)}</b></div>${m.score?.p ? `<div>Penalties ${m.score.p.join(' – ')}</div>` : m.score?.et ? '<div>After extra time</div>' : ''}<div class="vjs-fwc-match-viewer-info">${escape(m.date)} ${escape(m.time)}<br>${escape(m.ground)}</div><h3>Goals</h3>${goals.map(g => `<div class="vjs-fwc-match-viewer-goal-item team-${g.side}"><b>${escape(g.minute)}${g.offset ? `+${escape(g.offset)}` : ''}′</b> ${escape(g.name)} ${g.penalty ? '(P)' : ''}${g.owngoal ? '(OG)' : ''}</div>`).join('') || '<span>No goals</span>'}</section>`;
    }
    if (selectedTeam) {
        const team = selectedTeam;
        sidebar.insertAdjacentHTML('beforeend', `<section class="vjs-wc-team-info"><div style="height:130px;text-align:center">${flag(team)}</div><table>${[['Name', team.name_normalised || team.name], ['Continent', team.continent], ['FIFA Code', team.fifa_code], ['Confederation', team.confed], ['Group', team.group]].map(([k, v]) => `<tr><th>${k}</th><td>${escape(v)}</td></tr>`).join('')}</table></section>`);
        const squad = await datasource.getSquad(team.name);
        if (token !== sidebarToken)
            return;
        if (squad)
            sidebar.insertAdjacentHTML('beforeend', `<section class="vjs-wc-squad-info"><h3>PLAYERS</h3>${squad.players.map(p => `<article style="padding:10px;border-bottom:1px solid #ddd"><b>${escape(p.number)} ${escape(p.name)}</b><div>${escape(p.pos)} · ${escape(p.date_of_birth)}</div><small>${escape(p.club?.name)} ${escape(p.club?.country)}</small></article>`).join('')}</section>`);
    }
    else if (!selectedMatch)
        sidebar.innerHTML = empty(view === 'group-stage' ? 'Select a team' : 'Select a team or match');
}
let sidebarToken = 0;
function selectMatch(match: any) { selectedMatch = match; void showSidebar(); }
function wireTeams(container: HTMLElement) { container.addEventListener('click', e => { const row = (e.target as HTMLElement).closest<HTMLElement>('[data-team]'); if (row) {
    e.stopPropagation();
    const team = byName.get(row.dataset.team!);
    if (team)
        void selectTeam(team);
} }); }
function paper(container: HTMLElement, nodes: any[], edges: any[], options: any, template: string) { const model = newInstance({ groupProperty: 'vjsGroup' }); const ui = model.renderPaper(container, { ...options, view: { nodes: { default: { template, events: { tap: (p: any) => selectMatch(p.obj.data) } } }, edges: { default: { detachable: false } } } }); model.load({ data: { nodes, edges } }); resources.push(ui); wireTeams(container); return ui; }
async function groups() {
    const groups = await datasource.getGroups();
    const gen = generation;
    const wrap = document.createElement('div');
    wrap.className = 'vjs-fwc-groups';
    body.append(wrap);
    await Promise.all(groups.map(async (group) => {
        const section = document.createElement('section');
        wrap.append(section);
        const info = await datasource.getGroupStats(group.name);
        if (gen !== generation)
            return;
        section.className = 'vjs-fwc-group';
        section.style.position = 'relative';
        section.innerHTML = `<div class="vjs-fwc-group-title">${escape(group.name)}</div><button title="Show stats table" style="position:absolute;right:10px;top:10px">▦</button><div class="group-paper" style="position:relative;flex:1;min-height:300px"></div><div class="group-table" hidden></div>`;
        const stats = info.stats, nodes = info.teams.map(team => ({ ...team, id: team.name, flagUrl: flagUrl(team), ...Object.fromEntries(['wins', 'draws', 'losses', 'goalsFor', 'goalsAgainst', 'points'].map(k => [k, stats[k][team.name]])), ranking: stats.rankings[team.name], stats: `<table><tr>${['W', 'D', 'L', 'F', 'A', 'P'].map(t => `<th>${t}</th>`).join('')}</tr><tr>${['wins', 'draws', 'losses', 'goalsFor', 'goalsAgainst', 'points'].map(k => `<td>${stats[k][team.name]}</td>`).join('')}</tr></table>` }));
        const model = newInstance({ groupProperty: 'vjsGroup' });
        const ui = model.renderPaper(section.querySelector<HTMLElement>('.group-paper')!, { layout: { type: CircularLayout.type, options: { _centerContent: true } }, zoomToFit: true, elementsDraggable: false, view: { nodes: { default: { template: '<div class="vjs-fwc-group-team-node" data-ranking="{{ranking}}"><div class="vjs-fwc-group-team"><img class="vjs-fwc-team-flag" src="{{flagUrl}}" alt="{{name}}"/></div><div><span style="white-space:nowrap">{{name}}</span><div class="inline-stats"><table><tr><th>W</th><th>D</th><th>L</th><th>F</th><th>A</th><th>P</th></tr><tr><td>{{wins}}</td><td>{{draws}}</td><td>{{losses}}</td><td>{{goalsFor}}</td><td>{{goalsAgainst}}</td><td>{{points}}</td></tr></table></div></div></div>', events: { tap: (p: any) => void selectTeam(p.obj.data), mouseover: (p: any) => model.addToSelection(p.obj.getAllEdges()), mouseout: (p: any) => model.removeFromSelection(p.obj.getAllEdges()) } } }, edges: { default: { detachable: false, anchor: 'Center', overlays: [{ type: LabelOverlay.type, options: { label: '{{team1Score}}', location: .35 } }, { type: LabelOverlay.type, options: { label: '{{team2Score}}', location: .65 } }], events: { tap: (p: any) => selectMatch(p.obj.data.match), mouseover: (p: any) => model.addToSelection(p.obj), mouseout: (p: any) => model.removeFromSelection(p.obj) } } } } });
        resources.push(ui);
        model.load({ data: { nodes, edges: info.matches.map(m => ({ source: m.team1, target: m.team2, data: { team1Score: String(m.score.ft[0]), team2Score: String(m.score.ft[1]), match: m } })) } });
        const table = section.querySelector<HTMLElement>('.group-table')!;
        table.innerHTML = `<table style="width:100%;background:white"><thead><tr>${['#', 'Team', 'W', 'D', 'L', 'F', 'A', 'GD', 'P'].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${stats.rankedTeams.map((t, i) => `<tr><td>${i + 1}</td><td>${escape(t.name)}</td>${['wins', 'draws', 'losses', 'goalsFor', 'goalsAgainst'].map(k => `<td>${stats[k][t.name]}</td>`).join('')}<td>${stats.goalsFor[t.name] - stats.goalsAgainst[t.name]}</td><td>${stats.points[t.name]}</td></tr>`).join('')}</tbody></table>`;
        section.querySelector('button')!.onclick = () => { table.hidden = !table.hidden; section.classList.toggle('vjs-fwc-group-with-stats', !table.hidden); section.querySelectorAll<HTMLElement>('.inline-stats').forEach(el => el.hidden = !table.hidden); section.querySelector('button')!.title = table.hidden ? 'Show stats table' : 'Hide stats table'; ui.zoomToFit(); };
    }));
}
async function teamJourney(team: any) { const host = body.querySelector<HTMLElement>('.journey')!; host.innerHTML = ''; const matches = (await datasource.getGroupStats('Group ' + team.group)).matches.filter(m => m.team1 === team.name || m.team2 === team.name); for (const round of ['Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final', 'Match for third place'])
    matches.push(...(await datasource.getMatchesForRound(round)).filter(m => m.team1 === team.name || m.team2 === team.name)); if (selectedTeam !== team)
    return; matches.sort((a, b) => a.date.localeCompare(b.date)); const nodes = matches.map(m => ({ ...matchNode(m), card: `<div class="vjs-fwc-team-journey-item">${summary(m)}<div><b>${escape(m.round || m.group)}</b><div>${escape(m.date)} ${escape(m.time)}</div><small>${escape(m.ground)}</small></div></div>` })); paper(host, nodes, nodes.slice(1).map((n, i) => ({ source: nodes[i].id, target: n.id })), { layout: { type: 'Column', options: { padding: { x: 50, y: 20 } } }, scale: false, elementsDraggable: false }, '<div class="vjs-fwc-team-journey-item">' + matchTemplate + '<div><b>{{round}} {{group}}</b><div>{{date}} {{time}}</div><small>{{ground}}</small></div></div>'); body.querySelectorAll<HTMLElement>('[data-list-team]').forEach(el => el.classList.toggle('vjs-fwc-teams-list-item-selected', el.dataset.listTeam === team.name)); }
async function tournament() { const gen = generation; const rounds = await Promise.all(['Final', 'Semi-final', 'Quarter-final', 'Round of 16', 'Round of 32'].map(r => datasource.getMatchesForRound(r))); if (gen !== generation)
    return; const lists = rounds.map(ms => ms.map(matchNode)); const edges: any[] = []; for (let i = 0; i < lists.length - 1; i++)
    for (const m of lists[i])
        for (const previous of lists[i + 1])
            if (i === 0 || [previous.team1, previous.team2].some(t => t === m.team1 || t === m.team2))
                edges.push({ source: m.id, target: previous.id }); const canvas = document.createElement('div'); canvas.style.cssText = 'height:100%;position:relative'; body.append(canvas); const model = newInstance({ groupProperty: 'vjsGroup' }), surface = model.render(canvas, { layout: { type: 'Hierarchy', options: { invert: true, axis: 'vertical', unattachedRootPadding: 0, padding: { x: 160, y: 40 } } }, edges: { connector: 'Orthogonal', overlays: [{ type: 'PlainArrow', options: { direction: -1, location: 0 } }] }, zoomToFit: true, elementsDraggable: false, plugins: [{ type: BackgroundPlugin.type, options: { type: GeneratedGridBackground.type } }], view: { nodes: { default: { template: matchTemplate, events: { tap: (p: any) => { model.setSelection(p.obj); selectMatch(p.obj.data); } } } } } }); resources.push(surface); model.load({ data: { nodes: lists.flat(), edges } }); const controls = document.createElement('div'); canvas.append(controls); new ControlsComponent(controls, surface, { clear: false, undoRedo: false }); wireTeams(canvas); }
async function render() { generation++; resources.forEach(r => r.destroy?.()); resources = []; selectedTeam = null; selectedMatch = null; body.innerHTML = ''; void showSidebar(); if (view === 'group-stage')
    await groups();
else if (view === 'tournament')
    await tournament();
else {
    body.innerHTML = '<div style="display:flex;height:100%"><div class="vjs-fwc-teams-list" style="width:35%;overflow:auto"></div><div class="journey" style="position:relative;flex:1;height:100%"></div></div>';
    const list = body.querySelector<HTMLElement>('.vjs-fwc-teams-list')!;
    list.innerHTML = [...teams].sort((a, b) => a.name.localeCompare(b.name)).map(t => `<div class="vjs-fwc-teams-list-item" data-list-team="${escape(t.name)}"><div class="vjs-fwc-teams-list-item-flag">${flag(t)}</div><div><strong>${escape(t.name)}</strong><div>${escape(t.continent)} · ${escape(t.confed)} · ${escape(t.group)}</div></div></div>`).join('');
    list.onclick = e => { const item = (e.target as HTMLElement).closest<HTMLElement>('[data-list-team]'); if (item)
        void selectTeam(byName.get(item.dataset.listTeam!)); };
} }
for (const [id, label] of [['teams', 'Teams'], ['group-stage', 'Group Stage'], ['tournament', 'Tournament']]) {
    const button = document.createElement('button');
    button.className = 'vjs-fwc-header-link';
    button.textContent = label;
    button.onclick = () => { view = id; void render(); };
    root.querySelector('nav')!.append(button);
}
await render();
