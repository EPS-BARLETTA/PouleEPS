'use strict';
// PoulesEPS ouverte depuis le carnet EPS : chaque équipe est un groupe de la classe,
// et chaque membre présent retrouve le classement et les scores dans sa fiche. Ouverte seule, rien ne change.
(() => {
  if (!CarnetKit.on) return;
  const $ = id => document.getElementById(id);
  const read = () => { try { return JSON.parse(localStorage.getItem('poules-eps-v1')); } catch { return null; } };
  function publish() {
    const s = read();
    if (!s?.rounds?.length) return;
    // Une poule = un tirage : en générer une autre garde les résultats de la première dans les fiches.
    const id = [...JSON.stringify(s.rounds)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
    const name = i => s.names[i] || 'Équipe ' + (i + 1);
    const rows = [...$('tbody').rows].map(r => [...r.cells].map(c => c.textContent));
    CarnetKit.sync('poule' + id, Array.from({length: s.count}, (_, i) => {
      const details = s.rounds.flat().filter(m => m.a === i || m.b === i).map(m => {
        const score = s.scores[[m.a, m.b, m.leg].join('-')];
        if (!score || score.a === '' || score.b === '' || score.a == null || score.b == null) return null;
        const [us, them, other] = m.a === i ? [score.a, score.b, m.b] : [score.b, score.a, m.a];
        return {group: 'Match', label: 'contre ' + name(other), value: `${us} – ${them}`};
      }).filter(Boolean);
      const row = rows.find(r => r[1] === name(i));
      if (!details.length || !row) return null;
      return {who: name(i), title: 'Poule', summary: `Rang ${row[0]} sur ${s.count} · ${row[9]} point${Math.abs(row[9]) > 1 ? 's' : ''}`, badges: [`${row[3]} V / ${+row[4] ? row[4] + ' N / ' : ''}${row[5]} D`, `Diff. ${row[8] > 0 ? '+' : ''}${row[8]}`], details};
    }).filter(Boolean));
  }
  CarnetKit.onSave(publish);

  document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const set = (el, value, type) => { el.value = value; el.dispatchEvent(new Event(type, {bubbles: true})); };
    const boxes = () => [...$('teams').querySelectorAll('input')];
    function useGroups() {
      const groups = CarnetKit.groups();
      if (groups.length < 2) return Carnet.editGroups().then(list => { if (list.length > 1) useGroups(); }, () => {});
      for (const g of groups) CarnetKit.name(g.name, {ids: g.students, group: g.name});
      set($('count'), Math.min(32, groups.length), 'change');
      boxes().forEach((box, i) => set(box, groups[i].name, 'input'));
    }
    const button = document.createElement('button');
    button.type = 'button'; button.id = 'carnetTeams'; button.textContent = '👥 Mettre les groupes de ma classe'; button.style.margin = '10px 0';
    button.onclick = () => { if (!read()?.rounds?.length || confirm('Remplacer les équipes actuelles par les groupes de ma classe ? Le tirage et les scores sont gardés.')) useGroups(); };
    $('teams').before(button);
    $('teams').addEventListener('click', e => {
      const box = e.target.closest('input[data-team]');
      if (!box) return;
      box.blur();
      CarnetKit.pick({title: 'Équipe ' + (+box.dataset.team + 1), multi: true}).then(who => { if (who) set(box, who.label, 'input'); });
    });
    if (CarnetKit.newDay) { publish(); CarnetKit.settle(); }
    if (!read()?.rounds?.length && CarnetKit.groups().length > 1) useGroups();
  }));
})();
