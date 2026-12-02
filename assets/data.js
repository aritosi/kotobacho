/* ことば帖 — 原型样例内容
 * 全部课源与例句为自编演示内容，不包含教材原文。
 * ruby 标记：{漢字|かんじ}
 */
window.KB = (() => {
  const N4_SOURCE = {
    title: '自编课源 · 引っ越しの日',
    format: '粘贴文本 · 4 段',
    paragraphs: [
      {
        id: 'p1',
        text: '李さんは先月、駅の近くのアパートへ引っ越しました。荷物はもうほとんど箱に詰めてしまいましたが、台所の道具だけはまだ段ボールに入っていません。'
      },
      {
        id: 'p2',
        text: '新しい部屋は南向きで、窓が大きく開けてあります。カーテンももう掛けてあります。李さんは「前の部屋より明るいですね」と言いました。'
      },
      {
        id: 'p3',
        text: '引っ越しの日、李さんはうっかり古い鍵を捨ててしまいました。大家さんに連絡すると、「新しい鍵は管理人室に置いてあります」と教えてくれました。'
      },
      {
        id: 'p4',
        text: '週末、李さんは友だちと近くのスーパーへ行きました。冷蔵庫に飲み物が冷やしてあるので、友だちは「いい部屋ですね」と笑いました。'
      }
    ]
  };

  const N3_SOURCE = {
    title: '自编课源 · 町内会のお知らせ',
    format: '粘贴文本 · 4 段',
    paragraphs: [
      {
        id: 'p1',
        text: '来月から、町内会の会議はオンラインで行うことになりました。会議の日は毎月第一土曜日です。参加できない人は、前の日までに連絡するようにしてください。'
      },
      {
        id: 'p2',
        text: 'ごみの収集時間が変わります。朝8時までに出すことにしました。前の日の夜には出さないようにお願いします。'
      },
      {
        id: 'p3',
        text: '町内会では、毎月一度、公園の清掃を行うことにしました。軍手とほうきは町内会館に用意してあります。参加できる人は、当日の朝9時に公園へ来てください。'
      },
      {
        id: 'p4',
        text: 'また、防災訓練は今年から秋に行うことになりました。参加する人は、飲み物を持ってくるようにしてください。くわしい日程は、来月の回覧板でお知らせします。'
      }
    ]
  };

  const N4_LESSON = {
    id: 'n4-lesson',
    type: 'lesson',
    level: 'N4',
    levelLabel: 'N4 参考',
    title: '第7課 引っ越しの日',
    shortTitle: '引っ越しの日',
    grammar: '〜てしまう / 〜てある',
    grammarList: ['〜てしまう', '〜てある', '〜ておく（復習）'],
    objective: '学生能区分「〜てしまう」的完成／遗憾语气与「〜てある」的结果状态，并在搬家场景中用两种句型各说出一句符合语境的话。',
    source: N4_SOURCE,
    objectives: [
      '能区分「〜てしまう」（完成・遗憾）与「〜てある」（某人做后的结果状态）的形式与意义。',
      '能根据搬家场景，用两种句型各说出一句符合语境的话。',
      '能在 6 个句子中，根据上下文选择正确形式，正确率达到 5/6。'
    ],
    keyPoints: [
      '「〜てしまう」：动作完成，或带有遗憾、不由自主的语感。',
      '「〜てある」：他动词て形＋ある，表示某人做过某事后留下的结果状态，动作主体通常不出现。',
      '对比：「窓が開いている」（自动词结果）／「窓が開けてある」（某人打开后的状态）。'
    ],
    examples: [
      {
        jp: '荷物はもうほとんど箱に{詰めて|つめて}しまいました。',
        zh: '行李已经几乎都装进箱子了。（完成）',
        type: 'source',
        ref: 'p1',
        quote: '荷物はもうほとんど箱に詰めてしまいました。',
        note: '〜てしまう：完成'
      },
      {
        jp: '窓が大きく{開けて|あけて}あります。',
        zh: '窗户大开着。（某人打开后的状态）',
        type: 'source',
        ref: 'p2',
        quote: '窓が大きく開けてあります。',
        note: '〜てある：结果状态'
      },
      {
        jp: 'うっかり、古い{鍵|かぎ}を{捨てて|すてて}しまいました。',
        zh: '不小心把旧钥匙扔掉了。（遗憾）',
        type: 'source',
        ref: 'p3',
        quote: '李さんはうっかり古い鍵を捨ててしまいました。',
        note: '〜てしまう：遗憾'
      },
      {
        jp: '冷蔵庫に飲み物が{冷やして|ひやして}あります。',
        zh: '冰箱里冰着饮料。',
        type: 'source',
        ref: 'p4',
        quote: '冷蔵庫に飲み物が冷やしてある',
        note: '〜てある：结果状态'
      },
      {
        jp: '明日の発表の資料を、昨夜{準備して|じゅんびして}しまいました。',
        zh: '明天发表要用的资料，昨晚已经准备好了。（原创例句）',
        type: 'original',
        ref: null,
        quote: '',
        note: '原创例句：完成，无遗憾'
      }
    ],
    activities: [
      {
        title: '導入',
        desc: '看搬家照片，提问「引っ越しで大変だったことは？」。把学生回答中的动词写到黑板。',
        weight: 1,
        source: 'p1',
        output: '口头回答 / 黑板词'
      },
      {
        title: '文型提示',
        desc: '对比「〜てしまう」与「〜てある」的形式和意义，用课源例文标注动作主体与结果状态。',
        weight: 3,
        source: 'p1–p4',
        output: '板书对照表'
      },
      {
        title: 'ペア練習',
        desc: '6 个句子转换：普通形 → てしまう／てある。两人一组互相检查助词与动词形。',
        weight: 4,
        source: 'p1–p4',
        output: '练习纸 6 题'
      },
      {
        title: '応用会話',
        desc: '两人编一段「引っ越しのトラブル」小对话，至少各用一次「〜てしまう」和「〜てある」。',
        weight: 2,
        source: 'p3',
        output: '2 分钟对话'
      },
      {
        title: 'まとめ',
        desc: '出口卡：用今天的一个句型写一句关于自己房间的话；教师抽查 3 人。',
        weight: 1,
        source: '全课',
        output: '出口卡 1 句'
      }
    ],
    slides: [
      {
        eyebrow: 'LESSON 07',
        title: '引っ越しの日',
        subtitle: '第7課　〜てしまう・〜てある',
        kind: 'cover',
        lines: [
          { jp: 'ことばを、場面で。', zh: '在场景里学句型。' }
        ]
      },
      {
        eyebrow: '01 / 目標',
        title: '今日の目標',
        lines: [
          { jp: '「〜てしまう」の完了・残念のニュアンスがわかる。', zh: '理解「〜てしまう」的完成／遗憾语感。' },
          { jp: '「〜てある」で、結果の状態を言える。', zh: '能用「〜てある」描述结果状态。' },
          { jp: '引っ越しの場面で、二つの文型を使い分ける。', zh: '在搬家场景中区分使用两种句型。' }
        ]
      },
      {
        eyebrow: '02 / 形と意味',
        title: '形と意味',
        columns: [
          {
            head: '〜てしまう',
            form: 'Vて ＋ しまう',
            points: ['完了', '残念・後悔', '口語：〜ちゃう'],
            example: '荷物を{詰めて|つめて}しまいました。'
          },
          {
            head: '〜てある',
            form: '他動詞て ＋ ある',
            points: ['結果の状態', '動作主は見えない', '助詞は「が」'],
            example: '窓が{開けて|あけて}あります。'
          }
        ]
      },
      {
        eyebrow: '03 / 例文',
        title: '例文で確認',
        lines: [
          { jp: '荷物はもう箱に{詰めて|つめて}しまいました。', zh: '行李已经装进箱子了。' },
          { jp: '窓が大きく{開けて|あけて}あります。', zh: '窗户大开着。' },
          { jp: 'うっかり、古い{鍵|かぎ}を{捨てて|すてて}ちゃいました。', zh: '不小心把旧钥匙扔掉了。', flag: 'style' },
          { jp: '冷蔵庫に飲み物が{冷やして|ひやして}あります。', zh: '冰箱里冰着饮料。' }
        ],
        note: '口头变体「〜ちゃう」先听懂，书面练习统一用「〜てしまう」。'
      },
      {
        eyebrow: '04 / 練習',
        title: 'ペア練習',
        lines: [
          { jp: '① 窓／開ける → 窓が＿＿。', zh: '用「〜てある」完成句子。' },
          { jp: '② 荷物／詰める → 荷物を＿＿。', zh: '用「〜てしまう」完成句子。' },
          { jp: '③ 鍵／置く → 鍵は管理人室に＿＿。', zh: '注意助词与结果状态。' },
          { jp: '④ 自分の部屋について、一文作る。', zh: '用今天的一个句型写自己的房间。' }
        ]
      },
      {
        eyebrow: '05 / まとめ',
        title: '出口カード',
        lines: [
          { jp: '今日の文型を一つ使って、自分の部屋のことを書く。', zh: '用今天的一个句型写一句自己的房间。' },
          { jp: '例：ベッドの上に本が置いてあります。', zh: '例：床上放着书。' },
          { jp: '次回：第8課「引っ越しのあとで」', zh: '下次：第8课后半。' }
        ]
      }
    ],
    exitChecks: [
      '能说出「〜てしまう」的两种语感。',
      '能把「窓を開けました」改写成结果状态句。',
      '能自己造一句「〜てある」句，助词正确。'
    ]
  };

  const N3_LESSON = {
    id: 'n3-lesson',
    type: 'lesson',
    level: 'N3',
    levelLabel: 'N3 参考',
    title: '第9課 町内会のお知らせ',
    shortTitle: '町内会のお知らせ',
    grammar: '〜ようにする / 〜ことになる',
    grammarList: ['〜ようにする', '〜ことになる', '〜ように（目的）'],
    objective: '学生能读懂一则社区通知，区分「〜ようにする」的持续努力与「〜ことになる」的既定结果，并用自己的话复述变更事项。',
    source: N3_SOURCE,
    objectives: [
      '能区分「〜ようにする」（努力・习惯）与「〜ことになる」（客观决定・结果）的用法。',
      '能读懂社区通知，找出时间、地点与变更事项。',
      '能用两种句型各说出一条班级或社区规则。'
    ],
    keyPoints: [
      '「〜ようにする」：有意识地努力、养成习惯；否定形常表示“不要…”。',
      '「〜ことになる」：客观决定、安排或结果，不强调决定者。',
      '「〜ように」：表示目的，常与「忘れないように」「風邪をひかないように」连用。'
    ],
    examples: [
      {
        jp: '毎朝、新聞を{読む|よむ}ようにしています。',
        zh: '每天早上尽量读报纸。（持续努力）',
        type: 'original',
        ref: null,
        quote: '',
        note: '原创例句：持续努力'
      },
      {
        jp: '来月から、会議はオンラインで行うことになりました。',
        zh: '下个月起，会议决定在线上举行。（既定结果）',
        type: 'source',
        ref: 'p1',
        quote: '来月から、町内会の会議はオンラインで行うことになりました。',
        note: '〜ことになる：客观决定'
      },
      {
        jp: '忘れ物をしないように、持ち物を{確認して|かくにんして}ください。',
        zh: '为了不忘记东西，请确认随身物品。（目的）',
        type: 'original',
        ref: null,
        quote: '',
        note: '原创例句：目的用法'
      },
      {
        jp: 'ごみは前の日の夜には出さないことにしました。',
        zh: '垃圾决定不在前一天晚上拿出来。（自主决定）',
        type: 'source',
        ref: 'p2',
        quote: '前の日の夜には出さないようにお願いします。',
        note: '改编自课源 p2'
      },
      {
        jp: '健康のために、階段を{使う|つかう}ようにしています。',
        zh: '为了健康，尽量走楼梯。（原创例句）',
        type: 'original',
        ref: null,
        quote: '',
        note: '原创例句：持续努力'
      }
    ],
    activities: [
      {
        title: '導入',
        desc: '展示一则社区通知，提问「最近、町内会から何か届きましたか」。圈出学生认识的汉字词。',
        weight: 1,
        source: 'p1',
        output: '口头回答'
      },
      {
        title: '読解',
        desc: '读通知，找出「いつ・どこで・何が変わるか」，填写信息表。',
        weight: 3,
        source: 'p1–p2',
        output: '信息表 3 栏'
      },
      {
        title: '文型提示',
        desc: '对比「〜ことになる」与「〜ことにする」，用通知中的决定与自己的决定各举一例。',
        weight: 3,
        source: 'p1–p3',
        output: '板书对照'
      },
      {
        title: 'ペア練習',
        desc: '把 6 条班级规则改写成「〜ようにする／〜ことになる」，互相说明理由。',
        weight: 2,
        source: 'p2–p4',
        output: '练习纸 6 题'
      },
      {
        title: 'まとめ',
        desc: '用一句话向新同学说明本班的一条规则，教师记录使用句型。',
        weight: 1,
        source: '全课',
        output: '口头 1 句'
      }
    ],
    slides: [
      {
        eyebrow: 'LESSON 09',
        title: '町内会のお知らせ',
        subtitle: '第9課　〜ようにする・〜ことになる',
        kind: 'cover',
        lines: [
          { jp: '決まったこと、続けること。', zh: '已经决定的事，和要坚持的事。' }
        ]
      },
      {
        eyebrow: '01 / 目標',
        title: '今日の目標',
        lines: [
          { jp: '「〜ことになる」で、決まったことを言える。', zh: '能用「〜ことになる」说出既定事项。' },
          { jp: '「〜ようにする」で、続ける努力を言える。', zh: '能用「〜ようにする」说出持续努力。' },
          { jp: '通知を読んで、変更点を整理できる。', zh: '能读懂通知并整理变更点。' }
        ]
      },
      {
        eyebrow: '02 / 形と意味',
        title: '形と意味',
        columns: [
          {
            head: '〜ようにする',
            form: 'V辞書形／Vない ＋ ようにする',
            points: ['努力・習慣', '意志がある', '否定：しないように'],
            example: '毎朝、新聞を{読む|よむ}ようにしています。'
          },
          {
            head: '〜ことになる',
            form: 'V辞書形／Vない ＋ ことになる',
            points: ['客観的な決定', '決定者を出さない', '通知・案内でよく使う'],
            example: '会議はオンラインで行うことになりました。'
          }
        ]
      },
      {
        eyebrow: '03 / 例文',
        title: '例文で確認',
        lines: [
          { jp: '来月から、会議はオンラインで行うことになりました。', zh: '下个月起，会议决定在线上举行。' },
          { jp: '毎朝、新聞を{読む|よむ}ようにしています。', zh: '每天早上尽量读报纸。' },
          { jp: '忘れ物しないように、持ち物を{確認して|かくにんして}ください。', zh: '为了不忘记东西，请确认随身物品。', flag: 'style' },
          { jp: 'ごみは前の日の夜には出さないことにしました。', zh: '垃圾决定不在前一天晚上拿出来。' }
        ],
        note: '「ことにする」是自主决定；「ことになる」是客观决定。通知中多看到后者。'
      },
      {
        eyebrow: '04 / 練習',
        title: 'ペア練習',
        lines: [
          { jp: '① 毎日／復習する → ＿＿。', zh: '用「〜ようにしている」改写。' },
          { jp: '② 来月／会議をオンラインで行う → ＿＿。', zh: '用「〜ことになった」改写。' },
          { jp: '③ 忘れ物／しない → ＿＿、確認してください。', zh: '用「〜ように」连接。' },
          { jp: '④ 自分のクラスの規則を一つ説明する。', zh: '说明一条自己班级的规则。' }
        ]
      },
      {
        eyebrow: '05 / まとめ',
        title: '出口カード',
        lines: [
          { jp: '「〜ことになる」と「〜ようにする」を一つずつ使って、短文を二つ書く。', zh: '各用一次两种句型，写两个短句。' },
          { jp: '例：来月から朝礼は8時になる。／毎日、日本語を聞くようにしている。', zh: '例：下个月起早会改到8点。／每天尽量听日语。' },
          { jp: '次回：第10課「回覧板を回す」', zh: '下次：第10课。' }
        ]
      }
    ],
    exitChecks: [
      '能说出「ことにする」和「ことになる」的区别。',
      '能从通知中找出两个变更事项。',
      '能造一句「〜ようにしている」句。'
    ]
  };

  const N4_QUIZ = {
    id: 'n4-quiz',
    type: 'quiz',
    level: 'N4',
    levelLabel: 'N4 参考',
    title: '第7課 出口チェック',
    shortTitle: '第7課 出口チェック',
    grammar: '〜てしまう / 〜てある',
    grammarList: ['〜てしまう', '〜てある', '〜ておく（復習）'],
    objective: '用 8 道课堂题检查「〜てしまう / 〜てある」的完成与结果状态，以及「〜ておく」的准备用法。',
    source: N4_SOURCE,
    instructions: {
      choice: '次の文の（　）に入る最もよいものを、一つ選びなさい。',
      fill: '次の文の（　）に適切な形を書きなさい。'
    },
    questions: [
      {
        id: 'm1',
        type: 'choice',
        stem: '冷蔵庫にケーキが（　）。',
        options: ['入れてしまいます', '入れてあります', '入れておきます', '入れてみます'],
        answerIndex: 1,
        answer: '入れてあります',
        explanation: 'ケーキが入っている結果の状態を言うので「他動詞て形＋ある」。動作主は不明でもよい。',
        target: '〜てある',
        ref: 'p4',
        sourceQuote: '冷蔵庫に飲み物が冷やしてある',
        difficulty: 'N4 参考'
      },
      {
        id: 'm2',
        type: 'choice',
        stem: '財布を家に（　）。',
        options: ['忘れてあります', '忘れておきます', '忘れてしまいました', '忘れてみます'],
        answerIndex: 2,
        answer: '忘れてしまいました',
        explanation: '忘れたことを残念に述べるので「〜てしまう」の過去形。',
        target: '〜てしまう',
        ref: null,
        sourceQuote: '',
        difficulty: 'N4 参考'
      },
      {
        id: 'm3',
        type: 'choice',
        stem: '明日の会議のために、資料をコピーして（　）。',
        options: ['しまいます', 'あります', 'おきます', 'みます'],
        answerIndex: 2,
        answer: 'おきます',
        explanation: '明日のために準備するので「〜ておく」。',
        target: '〜ておく（復習）',
        ref: null,
        sourceQuote: '',
        difficulty: 'N4 参考'
      },
      {
        id: 'm4',
        type: 'choice',
        stem: '窓が（　）。',
        options: ['開けてあります', '開いています', '開けてしまいます', '開けておきます'],
        answerIndex: 0,
        answer: '開けてあります',
        explanation: '誰かが換気のために開けた結果の状態。このままでは「開いています」も文法的に成立するため、文脈を補う必要がある。',
        target: '〜てある',
        ref: 'p2',
        sourceQuote: '窓が大きく開けてあります',
        difficulty: 'N4 参考',
        flagged: 'ambiguous'
      },
      {
        id: 'm5',
        type: 'choice',
        stem: '会議に遅れて、課長に（　）しまいました。',
        options: ['怒って', '怒られて', '怒らせて', '怒られ'],
        answerIndex: 1,
        answer: '怒られて',
        explanation: '「課長に」なので受け身「怒られる」。そこに残念の「〜てしまう」が付く。',
        target: '〜てしまう',
        ref: null,
        sourceQuote: '',
        difficulty: 'N4 参考'
      },
      {
        id: 'm6',
        type: 'choice',
        stem: '引っ越しの荷物は、昨日のうちに（　）。',
        options: ['片付けてしまいました', '片付けてあります', '片付けておきます', '片付けてみます'],
        answerIndex: 0,
        answer: '片付けてしまいました',
        explanation: '「昨日のうちに」で完了を述べるので「〜てしまう」。',
        target: '〜てしまう',
        ref: 'p1',
        sourceQuote: '荷物はもうほとんど箱に詰めてしまいました',
        difficulty: 'N4 参考'
      },
      {
        id: 'm7',
        type: 'choice',
        stem: '新しい部屋には、ベッドがもう（　）。',
        options: ['運んでしまいます', '運んであります', '運んでおきます', '運んでみます'],
        answerIndex: 1,
        answer: '運んであります',
        explanation: 'ベッドが運ばれた結果の状態なので「〜てある」。',
        target: '〜てある',
        ref: 'p2',
        sourceQuote: 'カーテンももう掛けてあります',
        difficulty: 'N4 参考'
      },
      {
        id: 'm8',
        type: 'choice',
        stem: '部屋の鍵は管理人室に（　）。',
        options: ['置いてあります', '置いてしまいます', '置いておきます', '置いてみます'],
        answerIndex: 0,
        answer: '置いてあります',
        explanation: '鍵が置かれた結果の状態なので「〜てある」。',
        target: '〜てある',
        ref: 'p3',
        sourceQuote: '新しい鍵は管理人室に置いてあります',
        difficulty: 'N4 参考'
      },
      {
        id: 'f1',
        type: 'fill',
        stem: '大切な写真を消して（　）。',
        answer: 'しまいました',
        explanation: '残念な完了なので「〜てしまう」の過去形「しまいました」。',
        target: '〜てしまう',
        ref: null,
        sourceQuote: '',
        difficulty: 'N4 参考'
      },
      {
        id: 'f2',
        type: 'fill',
        stem: 'テーブルの上に資料が置いて（　）。',
        answer: 'あります',
        explanation: '資料が置かれた結果の状態なので「あります」。',
        target: '〜てある',
        ref: 'p4',
        sourceQuote: '冷蔵庫に飲み物が冷やしてある',
        difficulty: 'N4 参考'
      },
      {
        id: 'f3',
        type: 'fill',
        stem: 'パーティーの前に、部屋を掃除して（　）。',
        answer: 'おきました',
        explanation: 'パーティーのための準備なので「〜ておく」の過去形「おきました」。',
        target: '〜ておく（復習）',
        ref: null,
        sourceQuote: '',
        difficulty: 'N4 参考'
      },
      {
        id: 'f4',
        type: 'fill',
        stem: '昨日、宿題を全部やって（　）。',
        answer: 'しまいました',
        explanation: '全部終えたことを述べるので「〜てしまう」の過去形。',
        target: '〜てしまう',
        ref: null,
        sourceQuote: '',
        difficulty: 'N4 参考'
      }
    ]
  };

  const N3_QUIZ = {
    id: 'n3-quiz',
    type: 'quiz',
    level: 'N3',
    levelLabel: 'N3 参考',
    title: '第9課 出口チェック',
    shortTitle: '第9課 出口チェック',
    grammar: '〜ようにする / 〜ことになる',
    grammarList: ['〜ようにする', '〜ことになる', '〜ように（目的）'],
    objective: '用 8 道课堂题检查「〜ようにする / 〜ことになる」的努力与既定结果用法，以及「〜ように」的目的用法。',
    source: N3_SOURCE,
    instructions: {
      choice: '次の文の（　）に入る最もよいものを、一つ選びなさい。',
      fill: '次の文の（　）に適切な形を書きなさい。'
    },
    questions: [
      {
        id: 'm1',
        type: 'choice',
        stem: '健康のために、もう半年毎日30分歩く（　）。',
        options: ['ようにしています', 'ことになりました', 'ようにします', 'ことにしました'],
        answerIndex: 0,
        answer: 'ようにしています',
        explanation: '半年続けている努力なので「〜ようにしている」の現在形。',
        target: '〜ようにする',
        ref: null,
        sourceQuote: '',
        difficulty: 'N3 参考'
      },
      {
        id: 'm2',
        type: 'choice',
        stem: '来週から駅前の工事が始まる（　）。',
        options: ['ようにしています', 'ことになりました', 'ようにします', 'ことにしました'],
        answerIndex: 1,
        answer: 'ことになりました',
        explanation: '工事の開始は自分で決めることではないので「〜ことになる」。',
        target: '〜ことになる',
        ref: 'p1',
        sourceQuote: '来月から、町内会の会議はオンラインで行うことになりました',
        difficulty: 'N3 参考'
      },
      {
        id: 'm3',
        type: 'choice',
        stem: '忘れ物をしない（　）、持ち物を確認してください。',
        options: ['ために', 'ように', 'ことに', 'そうに'],
        answerIndex: 1,
        answer: 'ように',
        explanation: '「忘れ物をしない」という目的を表すので「〜ように」。',
        target: '〜ように（目的）',
        ref: 'p1',
        sourceQuote: '連絡するようにしてください',
        difficulty: 'N3 参考'
      },
      {
        id: 'm4',
        type: 'choice',
        stem: '会議は来週の水曜日に変更される（　）。',
        options: ['ようにしています', 'ことになりました', 'ようにします', 'ことにしました'],
        answerIndex: 1,
        answer: 'ことになりました',
        explanation: '会議の変更は自分一人で決めたことではないので「〜ことになる」。',
        target: '〜ことになる',
        ref: 'p1',
        sourceQuote: '来月から、町内会の会議はオンラインで行うことになりました',
        difficulty: 'N3 参考',
        flagged: 'ambiguous'
      },
      {
        id: 'm5',
        type: 'choice',
        stem: '甘いものを控える（　）しています。',
        options: ['ために', 'ように', 'ことに', 'そうに'],
        answerIndex: 1,
        answer: 'ように',
        explanation: '「控える」という努力の内容を「〜ようにしている」で表す。',
        target: '〜ようにする',
        ref: null,
        sourceQuote: '',
        difficulty: 'N3 参考'
      },
      {
        id: 'm6',
        type: 'choice',
        stem: 'ここ半年、週に一度は家族と食事をする（　）。',
        options: ['ようにしています', 'ことになりました', 'ようにします', 'ことにしました'],
        answerIndex: 0,
        answer: 'ようにしています',
        explanation: '半年続けている習慣なので「〜ようにしている」。',
        target: '〜ようにする',
        ref: null,
        sourceQuote: '',
        difficulty: 'N3 参考'
      },
      {
        id: 'm7',
        type: 'choice',
        stem: '旅行社の都合で、来月の旅行は中止する（　）。',
        options: ['ようにしています', 'ことになりました', 'ようにします', 'ことにしました'],
        answerIndex: 1,
        answer: 'ことになりました',
        explanation: '旅行社の都合による決定なので、決定者を出さない「〜ことになる」。',
        target: '〜ことになる',
        ref: null,
        sourceQuote: '',
        difficulty: 'N3 参考'
      },
      {
        id: 'm8',
        type: 'choice',
        stem: '風邪をひかない（　）、手を洗ってください。',
        options: ['ために', 'ように', 'ことに', 'そうに'],
        answerIndex: 1,
        answer: 'ように',
        explanation: '「風邪をひかない」という目的を表すので「〜ように」。',
        target: '〜ように（目的）',
        ref: 'p4',
        sourceQuote: '飲み物を持ってくるようにしてください',
        difficulty: 'N3 参考'
      },
      {
        id: 'f1',
        type: 'fill',
        stem: '毎晩、日記を書く（　）。',
        answer: 'ようにしています',
        explanation: '毎晩続けている努力なので「ようにしています」。',
        target: '〜ようにする',
        ref: null,
        sourceQuote: '',
        difficulty: 'N3 参考'
      },
      {
        id: 'f2',
        type: 'fill',
        stem: '来月、大阪へ転勤する（　）。',
        answer: 'ことになりました',
        explanation: '会社の決定なので「ことになりました」。',
        target: '〜ことになる',
        ref: null,
        sourceQuote: '',
        difficulty: 'N3 参考'
      },
      {
        id: 'f3',
        type: 'fill',
        stem: '風邪をひかない（　）気をつけてください。',
        answer: 'ように',
        explanation: '目的を表す「〜ように」。',
        target: '〜ように（目的）',
        ref: 'p4',
        sourceQuote: '飲み物を持ってくるようにしてください',
        difficulty: 'N3 参考'
      },
      {
        id: 'f4',
        type: 'fill',
        stem: '来月から、会議室の予約はアプリで行う（　）。',
        answer: 'ことになりました',
        explanation: '新しい取り決めなので「ことになりました」。',
        target: '〜ことになる',
        ref: 'p1',
        sourceQuote: '来月から、町内会の会議はオンラインで行うことになりました',
        difficulty: 'N3 参考'
      }
    ]
  };

  const TEMPLATES = {
    lesson: { N4: N4_LESSON, N3: N3_LESSON },
    quiz: { N4: N4_QUIZ, N3: N3_QUIZ }
  };

  const STATUS = {
    draft: { label: '草稿', tone: 'neutral' },
    source_ready: { label: '来源已确认', tone: 'neutral' },
    plan_ready: { label: '计划待确认', tone: 'amber' },
    generating: { label: '生成中', tone: 'blue' },
    review: { label: '待复核', tone: 'red' },
    confirmed: { label: '已确认', tone: 'green' },
    exported: { label: '已交付', tone: 'ink' }
  };

  const STAGES = [
    { key: 'read', label: '读取授权课源', detail: '解析段落与页码锚点' },
    { key: 'plan', label: '对齐教学目标', detail: '检查目标—活动—题目映射' },
    { key: 'draft', label: '起草教师内容', detail: '教案、课件或题面' },
    { key: 'link', label: '建立来源引用', detail: '逐条回链到原段' },
    { key: 'check', label: '专业与一致性检查', detail: '日语、难度、答案隔离' },
    { key: 'pack', label: '整理可编辑交付件', detail: '冻结首版供教师复核' }
  ];

  return {
    templates: TEMPLATES,
    status: STATUS,
    stages: STAGES,
    sampleSources: { N4: N4_SOURCE, N3: N3_SOURCE }
  };
})();
