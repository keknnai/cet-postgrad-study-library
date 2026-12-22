/* ==========================================================================
   过线资料室 · 智能学习引擎
   - 资料问答：基于内置资料的检索（BM25 风格的字段加权关键词匹配）+ 抽取式回答
   - 作文批改：LanguageTool 语法检查 + 规则评分 + 表达升级建议
   - 翻译润色：MyMemory 机器翻译 + 表达整理 + 翻译亮点说明
   所有外部服务均可在 assets/js/config.js 中替换；无密钥、纯前端调用。
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.STUDY_DATA;
  var CONFIG = window.AI_CONFIG || {};
  var STOP_WORDS = new Set(['怎么','怎样','如何','什么','可以','需要','应该','请问','一下','我们','这个','那个','哪些','以及','还是','有没有','推荐','复习','备考','方法','提高','最好','有效','怎么练','哪些','哪个','为什么','是否','能否','的话','然后','一个','一些','关于','对于','进行','the','a','an','to','of','and','or','in','on','for','with','is','are','was','were','be','been','being','how','what','can','should','i','my','me','it','this','that','do','does','did','by','from','at','as','about','will','would','you','your','we','our','they','their','he','she','his','her','not','but','so','if','than','then','there']);

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function unique(list) { return Array.from(new Set(list)); }

  /* ------------------------------------------------------------------ */
  /* 资料检索（移植自原应用的关键词字段加权算法）                          */
  /* ------------------------------------------------------------------ */
  function normalize(text) {
    return String(text || '').toLowerCase().replace(/[\s，。！？,.!?;:：；、（）()【】[\]“”"'《》<>\-]+/g, ' ').trim();
  }
  function tokenize(normalized) {
    var tokens = new Set();
    (normalized.match(/[a-z][a-z0-9-]{1,}/g) || []).forEach(function (w) {
      if (w.length >= 2 && !STOP_WORDS.has(w)) tokens.add(w);
    });
    (normalized.match(/[\u4e00-\u9fff]+/g) || []).forEach(function (run) {
      if (run.length >= 2 && run.length <= 6 && !STOP_WORDS.has(run)) tokens.add(run);
      for (var n = 2; n <= 4; n += 1) {
        for (var i = 0; i + n <= run.length; i += 1) {
          var sub = run.slice(i, i + n);
          if (!STOP_WORDS.has(sub)) tokens.add(sub);
        }
      }
    });
    return Array.from(tokens);
  }
  function scoreResource(resource, tokens, normalized) {
    var title = resource.title.toLowerCase();
    var keywords = resource.keywords.join(' ').toLowerCase();
    var tags = resource.tags.join(' ').toLowerCase();
    var summary = resource.summary.toLowerCase();
    var outline = resource.outline.join(' ').toLowerCase();
    var source = String(resource.source || '').toLowerCase();
    var score = 0;
    tokens.forEach(function (t) {
      if (t.length < 2) return;
      if (title.indexOf(t) >= 0) score += 7;
      if (keywords.indexOf(t) >= 0) score += 5;
      if (tags.indexOf(t) >= 0) score += 4;
      if (summary.indexOf(t) >= 0) score += 2;
      if (outline.indexOf(t) >= 0) score += 2;
      if (source.indexOf(t) >= 0) score += 1;
    });
    resource.keywords.forEach(function (k) {
      var kw = k.toLowerCase();
      if (kw.length >= 2 && normalized.indexOf(kw) >= 0) score += 4;
    });
    return score;
  }
  function snippetOf(resource) {
    function clip(s, n) { return s.length <= n ? s : s.slice(0, n).trim() + '…'; }
    var point = resource.outline[0] || '';
    var summary = clip(resource.summary, 115);
    return point ? summary + ' 目录要点：' + clip(point, 80) : summary;
  }
  function retrieve(question, limit) {
    limit = limit || 3;
    var normalized = normalize(question);
    if (!normalized) return [];
    var tokens = tokenize(normalized);
    if (!tokens.length) return [];
    return DATA.resources.map(function (r) { return { resource: r, score: scoreResource(r, tokens, normalized) }; })
      .filter(function (x) { return x.score >= 12; })
      .sort(function (a, b) { return b.score - a.score || a.resource.title.localeCompare(b.resource.title, 'zh-CN'); })
      .slice(0, limit)
      .map(function (x, i) {
        var r = x.resource;
        return {
          resource: r,
          score: x.score,
          citation: {
            index: i + 1, resourceId: r.id, title: r.title, source: r.source,
            subject: DATA.subjects[r.subject].label, type: DATA.types[r.type].label,
            snippet: snippetOf(r), exam: r.exam
          }
        };
      });
  }

  /* ------------------------------------------------------------------ */
  /* 资料问答：抽取式答案生成                                              */
  /* ------------------------------------------------------------------ */
  function outlineRelevance(item, normalized, tokens) {
    var lower = item.toLowerCase();
    var score = 0;
    tokens.forEach(function (t) { if (t.length >= 2 && lower.indexOf(t) >= 0) score += 2; });
    if (normalized && lower.indexOf(normalized) >= 0) score += 3;
    return score + 1; // stable tie-breaker: keep original order
  }
  function buildQaAnswer(question, retrieved) {
    var tokens = tokenize(normalize(question));
    var normalized = normalize(question);
    var intro = '<p>结合内置资料，准备「' + esc(question) + '」可以按下面的顺序推进：先建立框架，再做专项，最后用真题或清单检验。</p>';
    var points = retrieved.map(function (item, i) {
      var r = item.resource;
      var outline = r.outline.slice().sort(function (a, b) {
        return outlineRelevance(b, normalized, tokens) - outlineRelevance(a, normalized, tokens);
      }).slice(0, 2);
      var cite = '<span class="cite">[' + item.citation.index + ']</span>';
      var items = outline.map(function (o) { return '<li>' + esc(o) + ' ' + cite + '</li>'; }).join('');
      return '<div class="qa-point">' +
        '<p><strong>' + (i + 1) + '. 《' + esc(r.title) + '》</strong> ' + esc(r.summary) + ' ' + cite + '</p>' +
        '<ul>' + items +
        '<li>适合人群：' + esc(r.audience.join('；')) + ' ' + cite + '</li></ul>' +
        '</div>';
    }).join('');
    var closing = '<p class="qa-closing">建议把资料目录拆成每天 20–30 分钟的小任务：先浏览目录要点，再完成对应的专项练习，最后把错题和生词回填到复习清单里。若某份资料暂时用不上，可以先收藏，等进入下一阶段再回来。</p>';
    return intro + points + closing;
  }
  async function answerQuestion(question) {
    var q = String(question || '').trim();
    if (!q) throw new Error('请输入问题。');
    var retrieved = retrieve(q);
    if (!retrieved.length) {
      return {
        notFound: true,
        answerHtml: '<p>当前内置知识库中没有找到与这个问题直接相关的资料，无法给出有依据的回答。可以换成与四六级、考研英语或备考方法相关的问法，或先到资料库浏览对应资料。</p>',
        citations: []
      };
    }
    return {
      notFound: false,
      answerHtml: buildQaAnswer(q, retrieved),
      citations: retrieved.map(function (x) { return x.citation; })
    };
  }

  /* ------------------------------------------------------------------ */
  /* 作文批改                                                              */
  /* ------------------------------------------------------------------ */
  function fetchWithTimeout(url, options, timeoutMs) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs || 20000);
    var opts = Object.assign({}, options || {}, { signal: controller.signal });
    return fetch(url, opts).then(function (res) {
      clearTimeout(timer);
      return res;
    }).catch(function (err) {
      clearTimeout(timer);
      throw err;
    });
  }
  function decodeEntities(text) {
    if (!text) return '';
    var el = document.createElement('textarea');
    el.innerHTML = text;
    return el.value;
  }
  async function checkGrammar(text) {
    var endpoint = CONFIG.languageToolEndpoint || 'https://api.languagetool.org/v2/check';
    var body = new URLSearchParams();
    body.set('text', text);
    body.set('language', 'en-US');
    var res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
      body: body.toString()
    }, 20000);
    if (!res.ok) throw new Error('语法检查服务暂时不可用（HTTP ' + res.status + '）');
    return res.json();
  }
  function friendlyLtMessage(msg) {
    var map = [
      ['Grammatical problem', '语法结构或搭配有问题'],
      ['Possible agreement error', '可能存在主谓一致错误'],
      ['Possible spelling mistake found', '可能存在拼写错误'],
      ['Possible typo', '可能存在拼写错误']
    ];
    for (var i = 0; i < map.length; i += 1) {
      if (msg.indexOf(map[i][0]) >= 0) return map[i][1] + '（' + msg + '）';
    }
    return msg;
  }
  function extractFindings(lt, originalText) {
    var matches = (lt && lt.matches) || [];
    var typeLabels = { grammar: '语法', misspelling: '拼写', typography: '标点/排版', style: '表达', duplication: '重复', inconsistency: '一致性' };
    return matches.map(function (m) {
      var absStart = typeof m.offset === 'number' ? m.offset : 0;
      var absEnd = absStart + (m.length || 0);
      var original = originalText.slice(absStart, Math.max(absStart, absEnd));
      var replacements = (m.replacements || []).slice(0, 3).map(function (r) { return r.value; });
      var issueType = (m.rule && m.rule.issueType) || 'grammar';
      return {
        start: absStart,
        end: Math.max(absStart, absEnd),
        original: original,
        replacements: replacements,
        type: issueType,
        typeLabel: typeLabels[issueType] || '语言',
        message: friendlyLtMessage((m.shortMessage || m.message || '').trim()),
        ruleId: m.rule && m.rule.id
      };
    }).filter(function (f) { return f.original; });
  }
  function applyFindings(text, findings) {
    var result = text;
    var applied = [];
    findings.slice().sort(function (a, b) { return b.start - a.start || b.end - a.end; }).forEach(function (f) {
      if (!f.replacements.length) return;
      if (f.start < 0 || f.end > text.length || f.start >= f.end) return;
      for (var i = 0; i < applied.length; i += 1) {
        if (f.start < applied[i].end && f.end > applied[i].start) return;
      }
      applied.push({ start: f.start, end: f.end });
      result = result.slice(0, f.start) + f.replacements[0] + result.slice(f.end);
    });
    return result;
  }
  var PHRASE_UPGRADES = [
    [/\bvery important\b/gi, 'of great significance'],
    [/\bmore and more\b/gi, 'an increasing number of'],
    [/\ba lot of\b/gi, 'a considerable number of'],
    [/\bI think\b/g, 'From my perspective'],
    [/\bin my opinion\b/gi, 'from my standpoint'],
    [/\bvery good\b/gi, 'excellent'],
    [/\bgood\b/gi, 'beneficial'],
    [/\bbad\b/gi, 'detrimental'],
    [/\bbig\b/gi, 'substantial'],
    [/\bhelp\b/gi, 'facilitate'],
    [/\bshow\b/gi, 'demonstrate'],
    [/\bbecause\b/gi, 'owing to the fact that'],
    [/\bBut\b/g, 'However'],
    [/\bSo\b/g, 'Therefore'],
    [/\bpeople\b/gi, 'individuals'],
    [/\bget\b/gi, 'obtain'],
    [/\bthink about\b/gi, 'take into consideration']
  ];
  var UPGRADE_WHY = {
    'of great significance': '用名词短语提升正式度，避免 very + 形容词的口语化表达。',
    'an increasing number of': '书面语中更自然的数量表达，后接可数名词复数。',
    'a considerable number of': '更正式，适合议论文；不可数名词可用 a great deal of。',
    'From my perspective': '避免第一人称口语化开头，使观点表达更有论证感。',
    'from my standpoint': '替换 in my opinion，避免观点引导语重复。',
    'beneficial': '更精确地表达“有益的”。',
    'detrimental': '更正式地表达“有害的”，与 beneficial 形成对照。',
    'substantial': '修饰影响、变化、问题等抽象名词时更准确。',
    'facilitate': '表示“促进、便利”时更书面；后接名词或动名词。',
    'demonstrate': '议论文中引出 evidence / research 时更正式。',
    'owing to the fact that': '更书面的因果表达，也可用 since / as 避免重复。',
    'However': '句间转折更正式，注意其后加逗号。',
    'Therefore': '因果衔接更正式，可置于句首加逗号。',
    'individuals': '泛指“人们”时更正式。',
    'obtain': '表示“获得”时更正式，如 obtain knowledge / information。',
    'take into consideration': '表示“考虑”时更正式。'
  };
  var REFERENCE_REPLACEMENTS = [
    [/\bvery important\b/gi, 'of great significance'],
    [/\bmore and more\b/gi, 'an increasing number of'],
    [/\ba lot of\b/gi, 'a considerable number of'],
    [/\bI think\b/g, 'From my perspective'],
    [/\bin my opinion\b/gi, 'from my standpoint'],
    [/\bvery good\b/gi, 'excellent'],
    [/\bgood\b/gi, 'beneficial'],
    [/\bbad\b/gi, 'detrimental'],
    [/\bbig\b/gi, 'substantial'],
    [/\bpeople\b/gi, 'individuals']
  ];
  function splitSentences(text) {
    var normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (!normalized) return [];
    var parts = normalized.match(/[^.!?]+[.!?]+(?:["”’']*)?|[^.!?]+$/g) || [];
    return parts.map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function splitParagraphs(text) {
    var paragraphs = String(text || '').trim().split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    if (paragraphs.length === 1) {
      var sentences = splitSentences(paragraphs[0]);
      if (sentences.length >= 4) {
        paragraphs = [sentences[0], sentences.slice(1, -1).join(' '), sentences[sentences.length - 1]];
      }
    }
    return paragraphs;
  }
  function evaluateEssay(essay, standard) {
    var words = (essay.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || []);
    var wordCount = words.length;
    var sentences = splitSentences(essay);
    var paragraphs = String(essay || '').trim().split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    var connectors = ['however','therefore','moreover','furthermore','in addition','besides','firstly','first','secondly','second','finally','in conclusion','to sum up','all in all','on the other hand','for example','for instance','as a result','not only','although','while','whereas','in contrast','consequently','thus'];
    var lower = essay.toLowerCase();
    var connectorCount = connectors.reduce(function (sum, c) { return sum + (lower.split(c).length - 1); }, 0);
    var thesis = /(i (?:think|believe|argue|hold|am convinced)|in my (?:opinion|view)|from my (?:perspective|standpoint)|it is (?:clear|obvious|widely acknowledged) that)/i.test(essay);
    var conclusion = /(in conclusion|to sum up|all in all|in short|to conclude|for these reasons)/i.test(essay);
    var uniqueWords = new Set(words.map(function (w) { return w.toLowerCase(); })).size;
    var lexicalDiversity = wordCount ? uniqueWords / wordCount : 0;
    var avgSentence = sentences.length ? wordCount / sentences.length : wordCount;
    return { words: words, wordCount: wordCount, sentences: sentences, paragraphs: paragraphs, connectors: connectorCount, thesis: thesis, conclusion: conclusion, lexicalDiversity: lexicalDiversity, avgSentence: avgSentence, lower: lower };
  }
  function essayScore(metrics, standard, errorCount) {
    var caps = { wordCount: 0 };
    var lengthFactor = clamp(metrics.wordCount / Math.max(1, standard.minWords), 0, 1);
    var structure = clamp(0.45 + 0.15 * (metrics.paragraphs.length >= 3 ? 1 : 0) + 0.1 * (metrics.connectors >= 2 ? 1 : 0) + 0.1 * (metrics.conclusion ? 1 : 0) + 0.1 * (metrics.sentences.length >= 5 ? 1 : 0) + 0.1 * (metrics.avgSentence >= 12 && metrics.avgSentence <= 28 ? 1 : 0), 0, 1);
    var language = clamp(1 - Math.min(0.45, errorCount * 0.05) - (metrics.lexicalDiversity < 0.42 ? 0.08 : 0) - (metrics.avgSentence < 9 ? 0.05 : 0), 0.35, 1);
    var thesis = metrics.thesis ? 1 : 0.72;
    var raw = clamp(0.5 + 0.15 * thesis + 0.15 * structure + 0.2 * language, 0, 1);
    var cap = 1;
    if (metrics.wordCount < standard.minWords * 0.8) cap = 0.55;
    else if (metrics.wordCount < standard.minWords) cap = 0.72;
    else if (metrics.wordCount > standard.maxWords * 1.7) cap = 0.9;
    var score = Math.round(standard.maxScore * Math.min(raw, cap) * 2) / 2;
    score = clamp(score, Math.round(standard.maxScore * 0.25 * 2) / 2, Math.round(standard.maxScore * 0.95 * 2) / 2);
    return { score: score, lengthFactor: lengthFactor, structure: structure, language: language, thesis: thesis, cap: cap };
  }
  function buildEssayHtml(essay, standard, findings, ltError) {
    var metrics = evaluateEssay(essay, standard);
    if (metrics.wordCount < 5) throw new Error('请粘贴一篇完整的英文作文（至少 20 个字符、5 个英文单词）。');
    var errorCount = findings.filter(function (f) { return ['grammar','misspelling','typography'].indexOf(f.type) >= 0; }).length;
    var scoring = essayScore(metrics, standard, errorCount);
    var maxScore = standard.maxScore;
    var lengthText;
    if (metrics.wordCount < standard.minWords) lengthText = '篇幅偏短（约 ' + metrics.wordCount + ' 词，建议 ' + standard.wordGuidance + '）';
    else if (metrics.wordCount > standard.maxWords * 1.6) lengthText = '篇幅超出建议范围较多（约 ' + metrics.wordCount + ' 词，建议 ' + standard.wordGuidance + '）';
    else lengthText = '篇幅符合要求（约 ' + metrics.wordCount + ' 词，建议 ' + standard.wordGuidance + '）';
    var structureText = metrics.paragraphs.length >= 3 ? '分段清晰' : (metrics.paragraphs.length === 2 ? '有分段但层次可再优化' : '未分段，建议按“引入—论证—结论”分为三段');
    var languageText = errorCount === 0 ? '语言基本准确' : ('检测到 ' + errorCount + ' 处语法/拼写/排版提示');
    var scoreHtml = '<div class="score-line"><span class="score-num">' + scoring.score + '</span><span>/ ' + maxScore + ' 分</span><span class="pill pill-accent" style="margin-left:6px">' + esc(standard.label) + '</span></div>' +
      '<p><strong>分档依据：</strong>' + esc(lengthText) + '；' + esc(structureText) + '；' + esc(languageText) + '；' + (metrics.connectors >= 2 ? '使用了 ' + metrics.connectors + ' 处衔接表达' : '衔接表达偏少') + '。</p>' +
      '<p><strong>切题度评价：</strong>' + (metrics.thesis ? '首段有明确观点句，正文围绕主题展开' : '未识别到明确观点句，建议在首段末亮明立场') + '，' + (metrics.conclusion ? '结尾有总结或结论' : '结尾缺少总结句') + '。' + (metrics.paragraphs.length >= 3 && metrics.connectors >= 2 ? '整体结构完整，论据可以再补充具体例子。' : '建议补充 1–2 个具体论据，并用衔接词连接段落。') + '</p>' +
      (ltError ? '<p class="note-inline">语法检查服务暂时不可用，以上评分主要依据规则评估，建议稍后重试。</p>' : '');

    var errorsHtml;
    if (findings.length) {
      errorsHtml = '<ul class="finding-list">' + findings.slice(0, 10).map(function (f) {
        var fix = f.replacements.length ? esc(f.replacements.join(' / ')) : '建议改写';
        return '<li class="finding-item"><span class="pill pill-outline" style="height:18px;font-size:9px;margin-right:4px">' + esc(f.typeLabel) + '</span>' +
          '<span class="finding-orig">' + esc(f.original) + '</span> → <span class="finding-fix">' + fix + '</span>' +
          '<span class="finding-why">' + esc(f.message) + '</span></li>';
      }).join('') + '</ul>';
      if (findings.length > 10) errorsHtml += '<p class="note-inline" style="margin-top:8px">另有 ' + (findings.length - 10) + ' 处提示，建议逐句复查。</p>';
    } else {
      errorsHtml = '<p>未发现明显的语法、拼写或标点错误。' + (ltError ? '（语法检查服务暂时不可用，以下为本地规则判断。）' : '') + '</p><ul><li>最容易忽略的风险：主谓一致、冠词、单复数以及长句中的从句连接。</li><li>建议逐句朗读一遍，检查句子是否过长或缺少连接词。</li></ul>';
    }

    var foundSuggestions = [];
    PHRASE_UPGRADES.forEach(function (pair) {
      var re = pair[0];
      re.lastIndex = 0;
      if (re.test(essay)) {
        var sample = essay.match(pair[0]);
        var original = sample ? sample[0] : '';
        var to = pair[1];
        foundSuggestions.push({ original: original, target: to, why: UPGRADE_WHY[to] || '让表达更书面、更准确。' });
      }
    });
    var optimizationHtml;
    if (foundSuggestions.length) {
      optimizationHtml = '<ul class="finding-list">' + foundSuggestions.slice(0, 6).map(function (s) {
        return '<li class="finding-item"><span class="finding-orig">' + esc(s.original) + '</span> → <span class="finding-fix">' + esc(s.target) + '</span><span class="finding-why">' + esc(s.why) + '</span></li>';
      }).join('') + '</ul>';
    } else {
      optimizationHtml = '<p>原文中未命中可自动替换的高频基础表达，说明用词已有一定多样度。可以从下面的句式和衔接角度继续升级：</p>';
    }
    optimizationHtml += '<p style="margin-top:10px"><strong>可迁移句式模板：</strong></p><ul class="template-list"><li>It is widely acknowledged that + 句子, which + 句子.（用于引出普遍观点并补充结果）</li><li>Not only does + 主语 + 动词原形, but it also + 动词原形.（用于递进论证，注意倒装）</li><li>There is no denying that + 句子; therefore, + 句子.（用于强调并进行因果衔接）</li></ul>';

    // 参考范文：在原作文基础上修正语法并做表达升级
    var revised = applyFindings(essay, findings);
    REFERENCE_REPLACEMENTS.forEach(function (pair) { revised = revised.replace(pair[0], pair[1]); });
    revised = revised.replace(/\bself-discipline are\b/gi, 'self-discipline is');
    revised = revised.replace(/[ \t]+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
    revised = revised.replace(/(^|[.!?]\s+)([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); });
    var revisedParagraphs = splitParagraphs(revised);
    var sampleHtml = '<p class="note-inline" style="margin-bottom:8px">以下参考版本在原文基础上修正语法、替换部分基础表达并调整分段，便于对照学习；不等于唯一标准答案。</p>' +
      revisedParagraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '<ul class="template-list"><li>结构亮点：按“引入—论证—结论”组织段落，观点与结尾形成呼应。</li><li>语言亮点：根据原文中的基础表达给出更书面的替换，并以衔接词强化段落逻辑。</li><li>提升建议：把参考版本与原文逐句对照，重点记忆 3–5 个可迁移的表达。</li></ul>';

    return {
      standardLabel: standard.label,
      maxScore: standard.maxScore,
      wordGuidance: standard.wordGuidance,
      sections: {
        score: scoreHtml,
        errors: errorsHtml,
        optimization: optimizationHtml,
        sample: sampleHtml
      },
      metrics: {
        wordCount: metrics.wordCount,
        sentenceCount: metrics.sentences.length,
        paragraphCount: metrics.paragraphs.length,
        errorCount: errorCount
      }
    };
  }
  async function analyzeEssay(essay, standardKey) {
    var standard = DATA.essayStandards.find(function (s) { return s.key === standardKey; }) || DATA.essayStandards[0];
    var text = String(essay || '').trim();
    if (text.length < 20) throw new Error('请粘贴至少 20 个字符的英语作文。');
    if (text.length > 5000) throw new Error('作文内容请控制在 5000 字符以内。');
    var langTool = null;
    var ltError = null;
    try {
      langTool = await checkGrammar(text);
    } catch (err) {
      ltError = err && err.message ? err.message : '语法检查服务暂时不可用';
    }
    var findings = ltError ? [] : extractFindings(langTool, text);
    return buildEssayHtml(text, standard, findings, ltError);
  }

  /* ------------------------------------------------------------------ */
  /* 翻译润色                                                              */
  /* ------------------------------------------------------------------ */
  function detectDirection(text) {
    var zh = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    var en = (text.match(/[A-Za-z]/g) || []).length;
    if (zh > 0 && zh >= en && zh >= 1) {
      return { targetLanguage: 'en', directionLabel: '中译英', sourceLabel: '中文', targetLabel: '英文', langpair: 'zh-CN|en' };
    }
    return { targetLanguage: 'zh-CN', directionLabel: '英译中', sourceLabel: '英文', targetLabel: '中文', langpair: 'en|zh-CN' };
  }
  function splitForTranslation(text, maxLen) {
    var normalized = String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
    if (!normalized) return [];
    var units = normalized.match(/[^。！？!?\n]+[。！？!?]?|\n/g) || [normalized];
    var chunks = [];
    var current = '';
    units.forEach(function (unit) {
      var u = unit.trim();
      if (!u) return;
      if (u.length > maxLen) {
        if (current) { chunks.push(current); current = ''; }
        var pieces = u.match(new RegExp('[^，,；;：:\\s]{1,' + maxLen + '}[，,；;：:]?|\\S{1,' + maxLen + '}', 'g')) || [u.slice(0, maxLen)];
        pieces.forEach(function (p) { chunks.push(p); });
        return;
      }
      if ((current + u).length > maxLen) {
        if (current) chunks.push(current);
        current = u;
      } else {
        current += u;
      }
    });
    if (current) chunks.push(current);
    return chunks.filter(function (c) { return c.trim().length > 0; });
  }
  async function translateChunk(text, langpair) {
    var endpoint = CONFIG.myMemoryEndpoint || 'https://api.mymemory.translated.net/get';
    var url = endpoint + '?q=' + encodeURIComponent(text) + '&langpair=' + encodeURIComponent(langpair);
    var res = await fetchWithTimeout(url, { headers: { 'Accept': 'application/json' } }, 25000);
    if (!res.ok) throw new Error('翻译服务暂时不可用（HTTP ' + res.status + '）');
    var data = await res.json();
    if (!data || !data.responseData || !data.responseData.translatedText) {
      throw new Error((data && data.responseDetails) || '翻译服务没有返回结果');
    }
    return decodeEntities(data.responseData.translatedText);
  }
  async function translateText(text, info) {
    var maxLen = info.targetLanguage === 'en' ? 430 : 150;
    var chunks = splitForTranslation(text, maxLen);
    if (!chunks.length) throw new Error('请输入需要翻译的内容。');
    if (chunks.length > 30) throw new Error('内容较长，请分次翻译（一次不超过 30 个片段）。');
    var out = [];
    for (var i = 0; i < chunks.length; i += 1) {
      var translated = await translateChunk(chunks[i], info.langpair);
      if (translated) out.push(translated.trim());
      if (i < chunks.length - 1) await new Promise(function (r) { setTimeout(r, 120); });
    }
    return { text: out.join(info.targetLanguage === 'en' ? ' ' : '') };
  }
  function polishEnglish(text) {
    var out = text;
    out = out.replace(/Chinese traditional culture/gi, 'traditional Chinese culture');
    out = out.replace(/has a long history and is profound and extensive/gi, 'has a long history and is extensive and profound');
    out = out.replace(/rich and profound/gi, 'extensive and profound');
    out = out.replace(/has a long history and extensive and profound/gi, 'has a long history and is extensive and profound');
    out = out.replace(/\bmore and more\b/gi, 'an increasing number of');
    out = out.replace(/\ba lot of\b/gi, 'a considerable number of');
    out = out.replace(/\bI think\b/g, 'From my perspective');
    out = out.replace(/\bgood\b/gi, 'beneficial');
    out = out.replace(/\bbad\b/gi, 'detrimental');
    out = out.replace(/\bvery important\b/gi, 'of great significance');
    out = out.replace(/\s+([,.!?;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
    out = out.replace(/(^|[.!?]\s+)([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); });
    if (out && !/[.!?。！？]$/.test(out)) out += '.';
    return out;
  }
  function polishChinese(text) {
    var out = text;
    out = out.replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2');
    out = out.replace(/\s+([，。！？；：、])/g, '$1').replace(/([，。！？；：、])\s+/g, '$1');
    out = out.replace(/,,+/g, '，').replace(/.\.+/g, '。').replace(/\?\?+/g, '？');
    if (out && !/[。！？.!?]$/.test(out)) out += '。';
    return out.trim();
  }
  function buildHighlights(sourceText, translation, info) {
    var notes = [];
    DATA.translationGlossary.forEach(function (g) {
      if (info.targetLanguage === 'en') {
        if (sourceText.indexOf(g.source) >= 0) {
          var targetCore = g.target.split('/')[0].trim();
          if (translation.toLowerCase().indexOf(targetCore.toLowerCase()) >= 0 || g.source.length >= 4) {
            notes.push({ point: g.source, how: g.target, note: g.note });
          }
        }
      } else {
        var enCore = g.target.split('/')[0].trim();
        if (sourceText.toLowerCase().indexOf(enCore.toLowerCase()) >= 0 || translation.indexOf(g.source) >= 0) {
          notes.push({ point: enCore, how: g.source, note: g.note });
        }
      }
    });
    notes = notes.slice(0, 4);
    var fallback = [];
    if (info.targetLanguage === 'en') {
      fallback = [
        { point: '翻译要点：句子结构', how: '按原句信息顺序翻译，长句适当拆分', note: '考试翻译以信息完整、语法准确为先，避免为了追求复杂句式而漏译。', general: true },
        { point: '翻译要点：词汇选择', how: '优先使用常见、准确的对应词', note: '遇到不会的专有表达时，可以用简单词或解释性表达替换，不要留空。', general: true },
        { point: '翻译要点：衔接与标点', how: '按英文习惯调整标点与连接词', note: '注意主谓一致、时态统一和名词单复数。', general: true }
      ];
    } else {
      fallback = [
        { point: '翻译要点：语序调整', how: '按中文表达习惯重组语序', note: '英文长句中的定语从句、状语可以拆成中文短句，保证通顺。', general: true },
        { point: '翻译要点：术语对应', how: '核心术语保持前后一致', note: '同一概念在全文使用同一个中文说法，避免混用。', general: true },
        { point: '翻译要点：标点与衔接', how: '按中文习惯使用标点与关联词', note: '注意“的、地、得”和句子主干的完整性。', general: true }
      ];
    }
    while (notes.length < 3) {
      var item = fallback[notes.length];
      if (!item) break;
      notes.push(item);
    }
    return '<ul class="highlight-list">' + notes.map(function (n) {
      if (n.general) return '<li><strong>' + esc(n.point) + '</strong> → ' + esc(n.how) + '；提示：' + esc(n.note) + '</li>';
      return '<li><strong>原文「' + esc(n.point) + '」</strong> → 译文处理：' + esc(n.how) + '；表达亮点：' + esc(n.note) + '</li>';
    }).join('') + '</ul>';
  }
  async function translateAndPolish(text) {
    var source = String(text || '').trim();
    if (!source) throw new Error('请输入需要翻译的内容。');
    if (source.length > 3000) throw new Error('单次翻译建议控制在 3000 字符以内。');
    var info = detectDirection(source);
    var draft = (await translateText(source, info)).text;
    var polished = info.targetLanguage === 'en' ? polishEnglish(draft) : polishChinese(draft);
    var highlights = buildHighlights(source, polished, info);
    return {
      directionLabel: info.directionLabel,
      targetLanguage: info.targetLanguage,
      sourceText: source,
      translation: draft,
      polished: polished,
      highlights: highlights
    };
  }

  window.AIEngine = {
    retrieve: retrieve,
    answerQuestion: answerQuestion,
    analyzeEssay: analyzeEssay,
    translateAndPolish: translateAndPolish
  };
})();
