/* מנוע חישוב זכאות – מערכת מעקב בגרויות, פנימיית מבואות ים
 * עיקרון: כל עוד לא נערך דבר אצל חניך, משתמשים בערכים שהמאסטר חישב (ולכן התוצאה זהה למאסטר).
 * כשיש עריכה, מחשבים מחדש לפי כללי משרד החינוך: ציון עובר 55, ממוצע משוקלל לפי משקלי השאלונים,
 * ממוצע כללי משוקלל לפי יחידות, מינימום 21 יחידות, מקצועות חובה ומקצוע מוגבר 5 יח"ל.
 */
(function (root) {
  'use strict';
  var PASS = 55;
  var MIN_UNITS = 21;
  var EXCEL_AVG = 90, EXCEL_SLIGHT = 85;
  var CHANCE_LABEL = {
    eligible: 'זכאי/ת', good_chance: 'סיכוי טוב', moderate_chance: 'סיכוי בינוני', slight_chance: 'סיכוי נמוך',
    has_chance: 'יש סיכוי', no_chance: 'אין סיכוי כרגע'
  };

  function minUnits(subj) {
    var m = null;
    Object.values(subj.hash_to_questionnaire_group || {}).forEach(function (g) {
      if (g.study_units != null && (m == null || g.study_units < m)) m = g.study_units;
    });
    return m;
  }

  function emptyEdits() { return { scores: {}, groups: {} }; }

  function hasEdits(ed) {
    return !!ed && (Object.keys(ed.scores || {}).length > 0 || Object.keys(ed.groups || {}).length > 0);
  }

  /* מחשב מקצוע אחד */
  function evalSubject(data, st, code, ed, scores, opts) {
    var subj = data.code_to_subject[code];
    var e = st.code_to_subject_evaluations[code];
    var baseHash = e ? e.selected_evaluation : null;
    var baseEv = baseHash ? e.evaluations[baseHash] : null;
    var hash = (ed.groups && ed.groups[code] !== undefined) ? ed.groups[code] : baseHash;
    var info = subj || { name: code, is_required: false, is_elective: false, is_internal: false };
    var out = {
      code: code, name: info.name, isRequired: !!info.is_required, isElective: !!info.is_elective,
      isInternal: !!info.is_internal, isScience: !!info.is_science, hash: hash, removed: hash === 'none',
      participated: !!hash && hash !== 'none', edited: false
    };
    if (!out.participated || !subj) { out.status = out.removed ? 'removed' : 'notStarted'; out.units = subj ? minUnits(subj) : null; return out; }
    var g = subj.hash_to_questionnaire_group[hash];
    if (!g) { out.status = 'notStarted'; out.participated = false; return out; }
    out.groupName = g.name; out.groupCode = g.code; out.units = g.study_units;
    var groupQs = Object.keys(g.code_to_assignment);
    var editedQs = groupQs.filter(function (q) { return ed.scores && Object.prototype.hasOwnProperty.call(ed.scores, q); });
    var dirty = hash !== baseHash || editedQs.length > 0 || (opts && opts.fresh);
    out.edited = hash !== baseHash || editedQs.length > 0;

    var used, missing;
    if (!dirty && baseEv) {
      out.used = baseEv.used_questionnaires.slice();
      out.missing = baseEv.missing_questionnaires.slice();
      out.ws = baseEv.weighted_score; out.ss = baseEv.scaled_score;
      out.completed = baseEv.has_completed; out.passed = baseEv.has_passed;
      out.req = baseEv.required_score; out.rex = baseEv.required_excellency_score;
      out.acc = baseEv.accumulated_score; out.aw = baseEv.accumulated_weight;
      out.fromMaster = true;
    } else {
      if (hash === baseHash && baseEv) {
        used = new Set(baseEv.used_questionnaires); missing = new Set(baseEv.missing_questionnaires);
        editedQs.forEach(function (q) { if (scores[q]) { used.add(q); missing.delete(q); } else { used.delete(q); missing.add(q); } });
      } else {
        used = new Set(groupQs.filter(function (q) { return !!scores[q]; }));
        missing = new Set(groupQs.filter(function (q) {
          var a = g.code_to_assignment[q];
          return !scores[q] && a.requirement_type !== 'או';
        }));
      }
      var w = function (q) { return g.code_to_assignment[q] ? g.code_to_assignment[q].weight : 0; };
      var total = 0; used.forEach(function (q) { total += w(q); }); missing.forEach(function (q) { total += w(q); });
      if (!(total > 0)) total = 1;
      if (hash === baseHash && baseEv && !out.edited) total = 1;
      var acc = 0, aw = 0;
      used.forEach(function (q) { acc += scores[q].score * w(q) / total; aw += w(q) / total; });
      acc = Math.round(acc * 100) / 100; aw = Math.round(aw * 100) / 100;
      out.used = Array.from(used); out.missing = Array.from(missing);
      out.acc = acc; out.aw = aw;
      out.completed = missing.size === 0 && used.size > 0 && aw >= 0.99;
      out.ws = aw > 0 ? acc / aw : null;
      if (g.study_units == null) {
        out.passed = out.completed; out.ws = null; out.ss = null; out.req = null; out.rex = null;
      } else {
        out.passed = out.completed && Math.round(out.ws) >= PASS;
        if (out.completed || aw >= 1) { out.req = null; out.rex = null; }
        else {
          out.req = Math.max(5, Math.ceil((PASS - 0.5 - acc) / (1 - aw)));
          out.rex = Math.ceil((EXCEL_AVG - 0.5 - acc) / (1 - aw));
        }
        if (out.completed) out.ss = Math.round(out.ws);
        else if (!out.edited && baseEv) out.ss = baseEv.scaled_score;
        else {
          var bs = 0, bw = 0;
          out.used.forEach(function (q) {
            var sc = scores[q]; var a = g.code_to_assignment[q];
            var ext = sc.type === 'bagrut' || (sc.type === 'expected' && a && String(a.exam_type).indexOf('חיצ') === 0);
            if (ext) { bs += sc.score * a.weight; bw += a.weight; }
          });
          out.ss = bw > 0 ? Math.round(bs / bw) : 0;
        }
      }
    }
    if (out.ws != null) out.ws = Math.round(out.ws * 100) / 100;
    out.status = out.passed ? 'passed' : (out.completed ? 'failed' : 'pending');
    if (g.study_units == null && out.status === 'failed') out.status = 'pending';
    return out;
  }

  /* מודל התחזית שלנו (משמש רק לחניך שנערך, או להשוואה) */
  function chanceModel(slotStatus) {
    var sc = 0;
    slotStatus.forEach(function (s) {
      if (s.status === 'failed') sc += 1;
      else if (s.status === 'notStarted') sc += 0.5;
      else if (s.status === 'pending' && s.req != null) sc += s.req > 70 ? 1 : (s.req > 65 ? 0.5 : 0);
    });
    return sc < 2 ? 'good_chance' : (sc < 3 ? 'moderate_chance' : 'slight_chance');
  }

  function computeStudent(data, st, edIn, opts) {
    var ed = edIn || emptyEdits();
    opts = opts || {};
    var scores = {};
    Object.keys(st.code_to_score || {}).forEach(function (q) {
      var v = st.code_to_score[q];
      scores[q] = { score: v.score, type: v.score_type, src: 'master' };
    });
    Object.keys(ed.scores || {}).forEach(function (q) {
      var v = ed.scores[q];
      if (v == null || v.score === null || v.score === '' || isNaN(+v.score)) delete scores[q];
      else scores[q] = { score: +v.score, type: v.expected ? 'expected' : 'bagrut', src: v.expected ? 'expected' : 'edit' };
    });
    var codes = Object.keys(st.code_to_subject_evaluations || {});
    Object.keys(ed.groups || {}).forEach(function (c) { if (codes.indexOf(c) < 0) codes.push(c); });
    var subjects = {};
    codes.forEach(function (c) { if (data.code_to_subject[c]) subjects[c] = evalSubject(data, st, c, ed, scores, opts); });

    var edited = hasEdits(ed);
    var useMaster = !edited && !opts.fresh;
    var sm = st.summary || {};

    // מקצועות חובה לפי "משבצות"
    var slots = (data.master.required_subjects_slots || []).map(function (slot) {
      var best = null;
      slot.forEach(function (c) {
        var s = subjects[c];
        if (!s || !s.participated) return;
        if (!best || (s.status === 'passed' && best.status !== 'passed')) best = s;
      });
      if (best) return { codes: slot, code: best.code, name: best.name, status: best.status, req: best.req, units: best.units, ws: best.ws };
      var c0 = slot.find(function (c) { return data.code_to_subject[c]; }) || slot[0];
      var sub = data.code_to_subject[c0];
      return { codes: slot, code: c0, name: sub ? sub.name : c0, status: 'notStarted', req: null, units: sub ? minUnits(sub) : null };
    });

    var list = Object.values(subjects);
    var withUnits = list.filter(function (s) { return s.participated && s.units != null; });
    var passedUnits = withUnits.filter(function (s) { return s.passed; }).reduce(function (a, s) { return a + s.units; }, 0);
    var completedUnits = withUnits.filter(function (s) { return s.completed; }).reduce(function (a, s) { return a + s.units; }, 0);
    var potential = withUnits.reduce(function (a, s) { return a + s.units; }, 0) +
      slots.filter(function (s) { return s.status === 'notStarted'; }).reduce(function (a, s) { return a + (s.units || 0); }, 0);
    var num = 0, den = 0;
    withUnits.forEach(function (s) { if (s.ss) { num += s.ss * s.units; den += s.units; } });
    var total = useMaster ? sm.total_score : (den ? Math.round(num / den * 100) / 100 : null);

    var electives = list.filter(function (s) { return s.participated && s.isElective && s.units >= 5; });
    var electivePassed = electives.some(function (s) { return s.passed; });
    var internals = list.filter(function (s) { return s.isInternal; });

    var eng = subjects['016'] && subjects['016'].participated ? subjects['016'].units : 0;
    var math = subjects['035'] && subjects['035'].participated ? subjects['035'].units : 0;
    var minMath = data.master.min_excellency_math_study_units || 4;

    // ---- זכאות לבגרות ----
    var allSlotsPassed = slots.every(function (s) { return s.status === 'passed'; });
    var finalEligible = allSlotsPassed && electivePassed && passedUnits >= MIN_UNITS;
    var modelChance = chanceModel(slots);
    var chance = finalEligible ? 'eligible' : (useMaster ? sm.graduation_eligibility : modelChance);

    // ---- מצטיינים ----
    var excModel = 'no_chance';
    if (eng >= 5 && math >= minMath && total != null) excModel = total >= EXCEL_AVG ? 'has_chance' : (total >= EXCEL_SLIGHT ? 'slight_chance' : 'no_chance');
    var exc = useMaster ? sm.excellency_eligibility : excModel;

    // ---- תעודה אקדמית ----
    var academicModel = eng >= 4;
    var academic = useMaster ? !!sm.is_academic_eligible : academicModel;

    // ---- הייטק ----
    var sci5 = list.filter(function (s) { return s.participated && s.isScience && s.units >= 5; });
    var hitechModel = math >= 5 && eng >= 5 && sci5.length > 0;
    var hitech = useMaster ? !!sm.is_hi_tech_eligible : hitechModel;

    // ---- רמזור סיכון ----
    var anyFailed = slots.some(function (s) { return s.status === 'failed'; });
    var risky = slots.some(function (s) { return s.status === 'pending' && s.req != null && s.req > 65; });
    var light = 'green';
    if (chance === 'moderate_chance' || chance === 'slight_chance' || anyFailed) light = 'red';
    else if (risky || !electives.length || potential < MIN_UNITS) light = 'yellow';

    return {
      id: st.id, name: st.name, cls: st.class_number, gender: st.gender, edited: edited,
      subjects: subjects, slots: slots, scores: scores,
      passedUnits: passedUnits, completedUnits: completedUnits, potential: potential, total: total,
      electives: electives, electivePassed: electivePassed, internals: internals,
      eng: eng, math: math, minMath: minMath,
      chance: chance, modelChance: modelChance, masterChance: sm.graduation_eligibility,
      exc: exc, excModel: excModel, masterExc: sm.excellency_eligibility,
      academic: academic, academicModel: academicModel, masterAcademic: !!sm.is_academic_eligible,
      hitech: hitech, hitechModel: hitechModel, masterHitech: !!sm.is_hi_tech_eligible, sci5: sci5,
      finalEligible: finalEligible, light: light, summary: sm
    };
  }

  /* השוואה בין החישוב העצמאי שלנו לבין המאסטר (לחניכים בלי עריכות) */
  function compareWithMaster(data, st) {
    var mine = computeStudent(data, st, null, { fresh: true });
    var sm = st.summary || {};
    var gaps = [];
    function add(what, ours, theirs) { gaps.push({ what: what, ours: ours, theirs: theirs }); }
    Object.values(mine.subjects).forEach(function (s) {
      if (!s.participated) return;
      var e = st.code_to_subject_evaluations[s.code]; var v = e.evaluations[e.selected_evaluation];
      if (!v) return;
      if (!!v.has_passed !== !!s.passed) add(s.name + ': עבר?', s.passed ? 'כן' : 'לא', v.has_passed ? 'כן' : 'לא');
      if (v.weighted_score != null && s.ws != null && Math.abs(v.weighted_score - s.ws) > 0.01) add(s.name + ': ציון משוקלל', s.ws, v.weighted_score);
      if ((v.required_score || null) !== (s.req || null)) add(s.name + ': ציון נדרש למעבר', s.req, v.required_score);
    });
    if (sm.total_score != null && mine.total != null && Math.abs(sm.total_score - mine.total) > 0.011) add('ממוצע כללי', mine.total, sm.total_score);
    if (sm.potential_study_units != null && sm.potential_study_units !== mine.potential) add('יחידות פוטנציאליות', mine.potential, sm.potential_study_units);
    if (mine.modelChance !== sm.graduation_eligibility) add('תחזית זכאות לבגרות', CHANCE_LABEL[mine.modelChance], CHANCE_LABEL[sm.graduation_eligibility]);
    if (mine.excModel !== sm.excellency_eligibility) add('מצטיינים', CHANCE_LABEL[mine.excModel], CHANCE_LABEL[sm.excellency_eligibility]);
    if (mine.academicModel !== !!sm.is_academic_eligible) add('תעודה אקדמית', mine.academicModel ? 'כן' : 'לא', sm.is_academic_eligible ? 'כן' : 'לא');
    if (mine.hitechModel !== !!sm.is_hi_tech_eligible) add('הייטק', mine.hitechModel ? 'כן' : 'לא', sm.is_hi_tech_eligible ? 'כן' : 'לא');
    return gaps;
  }

  var api = { computeStudent: computeStudent, compareWithMaster: compareWithMaster, hasEdits: hasEdits,
    CHANCE_LABEL: CHANCE_LABEL, PASS: PASS, MIN_UNITS: MIN_UNITS, minUnits: minUnits };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
