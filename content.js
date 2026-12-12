/* QualiAktib guide content and method definitions */
(function () {
  var Q = (window.QA = window.QA || {});

  Q.DESIGNS = [
    { id: 'desc', name: 'Descriptive qualitative', fil: 'Paglalarawang kwalitatibo',
      what: 'Describes an experience or event in the participants’ own everyday words, staying close to the data (Sandelowski, 2000). The most common design for undergraduate and nursing theses.',
      when: 'You want a straight, rich description of what people experience, think or do, without building a theory or reaching for deep philosophical meaning.',
      rq: 'What are the experiences of public school teachers in implementing the MATATAG curriculum?',
      sample: 'Until saturation; commonly about 10–20 participants.',
      collect: 'Semi-structured interviews, focus group discussions, open-ended survey answers.',
      method: 'bc', methodNote: 'Thematic analysis (Braun & Clarke) or qualitative content analysis.' },
    { id: 'phen', name: 'Phenomenology', fil: 'Penomenolohiya',
      what: 'Studies the lived experience of a phenomenon and its essence — what it is like to go through it (Husserl; van Manen). Descriptive phenomenology commonly uses Colaizzi’s method.',
      when: 'All participants share one specific experience and you want its core meaning, e.g., being a working student or caring for a family member with dementia.',
      rq: 'What is the lived experience of mothers of children with autism in a rural barangay?',
      sample: 'Commonly 5–25 (Polkinghorne, 1989); Creswell suggests 3–10 people who have all lived the experience.',
      collect: 'In-depth, unstructured or semi-structured interviews; written accounts.',
      method: 'colaizzi', methodNote: 'Colaizzi’s 7 steps (descriptive). Interpretive (hermeneutic) studies often use IPA instead.' },
    { id: 'gt', name: 'Grounded theory', fil: 'Grounded theory',
      what: 'Builds a theory or model of a process from the data itself (Glaser & Strauss; Strauss & Corbin; Charmaz).',
      when: 'There is no good theory yet to explain a process, e.g., how first-generation students adjust to college.',
      rq: 'How do barangay health workers build trust with families who refuse vaccination?',
      sample: 'About 20–30 interviews (Creswell), sampled theoretically until categories are saturated.',
      collect: 'Interviews, with analysis running alongside data collection.',
      method: 'generic', methodNote: 'Open → axial/focused → selective/theoretical coding with constant comparison. QualiAktib supports the open and focused coding stages; build your model in the write-up.' },
    { id: 'case', name: 'Case study', fil: 'Pag-aaral ng kaso',
      what: 'An in-depth study of one or a few bounded cases — a person, program, school or event — in its real-life setting (Yin; Stake).',
      when: 'You want to understand how or why something happened within a specific, bounded case.',
      rq: 'How did one public high school sustain its feeding program during the pandemic?',
      sample: '1 case, or usually no more than 4–5 cases (Creswell).',
      collect: 'Several sources per case: interviews, observation, documents, artifacts.',
      method: 'bc', methodNote: 'Thematic analysis within each case, then across cases.' },
    { id: 'narr', name: 'Narrative inquiry', fil: 'Salaysay / naratibo',
      what: 'Gathers and retells the life stories of one or a few individuals, focusing on how they make sense of events over time (Clandinin & Connelly).',
      when: 'The story itself — its sequence, turning points and meaning — is what you want to understand.',
      rq: 'What are the life stories of OFW mothers who returned home for good?',
      sample: '1–2 individuals (Creswell), sometimes a few more.',
      collect: 'Long, open interviews; letters, journals, photos.',
      method: 'generic', methodNote: 'Narrative or thematic analysis; restory the account in time order in your write-up.' },
    { id: 'ethno', name: 'Ethnography', fil: 'Etnograpiya',
      what: 'Describes the shared patterns of behavior, beliefs and language of a culture-sharing group through prolonged fieldwork.',
      when: 'You can spend extended time with a group and want to understand its culture from the inside.',
      rq: 'What are the healing practices and beliefs of the Mangyan Hanunuo about childbirth?',
      sample: 'One culture-sharing group; many informants over a long period.',
      collect: 'Participant observation, field notes, informal and formal interviews, artifacts.',
      method: 'generic', methodNote: 'Code field notes and interviews; describe themes of the group’s culture.' },
    { id: 'sp', name: 'Sikolohiyang Pilipino–based (katutubong metodo)', fil: 'Katutubong pamamaraan',
      what: 'Uses indigenous Filipino research methods rooted in Sikolohiyang Pilipino (Enriquez; Santiago & Enriquez; Pe-Pua). The participant is treated as a kapwa, not an object of study, and the level of researcher–participant relationship matters to the quality of data.',
      when: 'Your participants are Filipino and you want natural, trust-based data — especially on sensitive or personal topics where formal interviews make people guarded.',
      rq: 'Ano ang mga karanasan ng mga kabataang magsasaka sa pagpapatuloy ng kanilang pag-aaral?',
      sample: 'Until saturation; often 6–15 kalahok, or small groups for ginabayang talakayan.',
      collect: 'Pakikipagkuwentuhan, ginabayang talakayan, pagtatanong-tanong, pakikipanuluyan; guided by pakikiramdam.',
      method: 'bc', methodNote: 'Usually thematic analysis; report the level of interaction reached (iskala ng mananaliksik) in your reflexivity.' }
  ];

  Q.METHODS = {
    bc: { name: 'Thematic analysis (Braun & Clarke)', short: 'Thematic analysis', cite: 'Braun & Clarke (2006, 2021)' },
    colaizzi: { name: 'Colaizzi’s descriptive phenomenological method', short: 'Colaizzi’s method', cite: 'Colaizzi (1978)' },
    generic: { name: 'General qualitative coding', short: 'Qualitative coding', cite: 'Saldaña (2021)' }
  };

  /* Steps: each check(p, h) returns {ok, msg}. h = helper stats */
  Q.STEPS = {
    bc: [
      { id: 'read', n: 'Familiarize yourself with the data', fil: 'Kilalanin ang datos', tab: 'data',
        how: 'Read every transcript at least once, actively. Mark each one as read and write familiarization notes: first impressions, striking ideas, possible patterns.',
        check: function (p, h) { return h.docs === 0 ? { ok: false, msg: 'Add your transcripts in Data first.' } : h.unread ? { ok: false, msg: h.unread + ' document(s) not yet marked as read.' } : !String(p.memos.familiar || '').trim() ? { ok: false, msg: 'Write your familiarization notes.' } : { ok: true }; } },
      { id: 'code', n: 'Generate initial codes', fil: 'Bumuo ng mga code', tab: 'code',
        how: 'Work through each transcript systematically. Tag meaningful excerpts with short codes that capture what is said or meant. Code everything relevant to your research question, not only what is frequent.',
        check: function (p, h) { return !h.docs || !p.excerpts.length ? { ok: false, msg: 'Code at least one excerpt in each document.' } : h.uncodedDocs ? { ok: false, msg: h.uncodedDocs + ' document(s) have no coded excerpt yet.' } : p.codes.length < 3 ? { ok: false, msg: 'Create at least 3 codes.' } : { ok: true }; } },
      { id: 'search', n: 'Search for themes', fil: 'Hanapin ang mga tema', tab: 'themes',
        how: 'Group related codes into candidate themes and subthemes. A theme captures a shared pattern of meaning around a central idea — not just a topic.',
        check: function (p, h) { return h.themesWithCodes < 1 ? { ok: false, msg: 'Create at least one theme and assign codes to it.' } : { ok: true }; } },
      { id: 'review', n: 'Review themes', fil: 'Suriin ang mga tema', tab: 'themes',
        how: 'Check each theme against its coded excerpts (do they fit?) and against the whole data set (does the set of themes tell the story?). Split, merge or drop themes as needed.',
        check: function (p, h) { return !p.checks.revExcerpts || !p.checks.revWhole ? { ok: false, msg: 'Tick both review checks in Themes.' } : { ok: true }; } },
      { id: 'define', n: 'Define and name themes', fil: 'Ilarawan at pangalanan', tab: 'themes',
        how: 'Write a short definition for each theme: what it is about, its scope, and how it relates to the other themes. Give each a clear, concise name.',
        check: function (p, h) { return h.undefinedThemes ? { ok: false, msg: h.undefinedThemes + ' theme(s) still need a definition.' } : h.mainThemes < 1 ? { ok: false, msg: 'Create at least one main theme.' } : { ok: true }; } },
      { id: 'report', n: 'Produce the report', fil: 'Isulat ang ulat', tab: 'write',
        how: 'Write each theme with your interpretation and vivid supporting quotes. Go beyond describing: say what the theme means and how it answers your research question.',
        check: function (p, h) { return h.unwrittenThemes ? { ok: false, msg: h.unwrittenThemes + ' theme(s) have no write-up yet.' } : { ok: true }; } }
    ],
    colaizzi: [
      { id: 'read', n: 'Read all descriptions', fil: 'Basahin ang lahat ng salaysay', tab: 'data',
        how: 'Read every participant’s account several times to get a feel for the whole. Mark each as read and note your impressions. Bracket (set aside) your own assumptions in your notes.',
        check: function (p, h) { return h.docs === 0 ? { ok: false, msg: 'Add your transcripts in Data first.' } : h.unread ? { ok: false, msg: h.unread + ' document(s) not yet marked as read.' } : !String(p.memos.familiar || '').trim() ? { ok: false, msg: 'Write your reading and bracketing notes.' } : { ok: true }; } },
      { id: 'code', n: 'Extract significant statements', fil: 'Kunin ang mahahalagang pahayag', tab: 'code',
        how: 'From each account, extract the phrases or sentences that directly relate to the phenomenon. In QualiAktib, each coded excerpt is a significant statement.',
        check: function (p, h) { return !h.docs || !p.excerpts.length ? { ok: false, msg: 'Code at least one excerpt in each document.' } : h.uncodedDocs ? { ok: false, msg: h.uncodedDocs + ' document(s) have no significant statement yet.' } : { ok: true }; } },
      { id: 'meaning', n: 'Formulate meanings', fil: 'Bumuo ng kahulugan', tab: 'code',
        how: 'For each significant statement, write its formulated meaning — what the participant meant, in your words, staying faithful to the statement. Then tag it with a code.',
        check: function (p, h) { return !p.excerpts.length ? { ok: false, msg: 'Extract significant statements first.' } : h.noMeaning ? { ok: false, msg: h.noMeaning + ' significant statement(s) still need a formulated meaning.' } : p.codes.length < 2 ? { ok: false, msg: 'Group your formulated meanings with codes.' } : { ok: true }; } },
      { id: 'search', n: 'Organize into theme clusters', fil: 'Pagsama-samahin sa tema', tab: 'themes',
        how: 'Group formulated meanings (through their codes) into theme clusters (subthemes), and clusters into emergent themes. Check them back against the original accounts.',
        check: function (p, h) { return h.themesWithCodes < 1 ? { ok: false, msg: 'Create emergent themes and assign codes.' } : h.undefinedThemes ? { ok: false, msg: h.undefinedThemes + ' theme(s) still need a definition.' } : { ok: true }; } },
      { id: 'exhaustive', n: 'Write the exhaustive description', fil: 'Komprehensibong paglalarawan', tab: 'write',
        how: 'Integrate all themes into a full, detailed description of the phenomenon as experienced by the participants.',
        check: function (p) { return String(p.writeup.exhaustive || '').trim().length < 50 ? { ok: false, msg: 'Write the exhaustive description in Write-up.' } : { ok: true }; } },
      { id: 'fundamental', n: 'Identify the fundamental structure', fil: 'Pangunahing istruktura', tab: 'write',
        how: 'Reduce the exhaustive description to a short, dense statement of the essential structure of the phenomenon.',
        check: function (p) { return String(p.writeup.fundamental || '').trim().length < 20 ? { ok: false, msg: 'Write the fundamental structure in Write-up.' } : { ok: true }; } },
      { id: 'member', n: 'Validate with participants', fil: 'Pagpapatunay ng kalahok', tab: 'write',
        how: 'Return the fundamental structure to participants (member checking) and ask if it captures their experience. Record what they said and any changes made.',
        check: function (p) { return String(p.writeup.member || '').trim().length < 10 ? { ok: false, msg: 'Record your member-checking results in Write-up.' } : { ok: true }; } }
    ],
    generic: [
      { id: 'read', n: 'Read and familiarize', fil: 'Basahin ang datos', tab: 'data',
        how: 'Read all your data closely. Mark each document as read and write first impressions.',
        check: function (p, h) { return h.docs === 0 ? { ok: false, msg: 'Add your data in Data first.' } : h.unread ? { ok: false, msg: h.unread + ' document(s) not yet marked as read.' } : !String(p.memos.familiar || '').trim() ? { ok: false, msg: 'Write your first-impression notes.' } : { ok: true }; } },
      { id: 'code', n: 'Code the data', fil: 'I-code ang datos', tab: 'code',
        how: 'Tag excerpts with codes. Compare new excerpts with earlier ones (constant comparison) and refine code definitions as you go.',
        check: function (p, h) { return !h.docs || !p.excerpts.length ? { ok: false, msg: 'Code at least one excerpt in each document.' } : h.uncodedDocs ? { ok: false, msg: h.uncodedDocs + ' document(s) have no coded excerpt yet.' } : p.codes.length < 3 ? { ok: false, msg: 'Create at least 3 codes.' } : { ok: true }; } },
      { id: 'search', n: 'Build categories or themes', fil: 'Bumuo ng kategorya', tab: 'themes',
        how: 'Group related codes into categories or themes, define each, and check them against the data.',
        check: function (p, h) { return h.themesWithCodes < 1 ? { ok: false, msg: 'Create a theme and assign codes.' } : h.undefinedThemes ? { ok: false, msg: h.undefinedThemes + ' theme(s) still need a definition.' } : { ok: true }; } },
      { id: 'report', n: 'Write up the findings', fil: 'Isulat ang resulta', tab: 'write',
        how: 'Present each theme with interpretation and supporting quotes.',
        check: function (p, h) { return h.unwrittenThemes ? { ok: false, msg: h.unwrittenThemes + ' theme(s) have no write-up yet.' } : { ok: true }; } }
    ]
  };

  Q.TRUST = [
    { id: 'member', n: 'Member checking', c: 'credibility', s: 'member checking, in which participants reviewed the findings to confirm that they reflected their experiences' },
    { id: 'peer', n: 'Peer debriefing', c: 'credibility', s: 'peer debriefing with a colleague familiar with qualitative research' },
    { id: 'tri', n: 'Triangulation', c: 'credibility', s: 'triangulation of data sources' },
    { id: 'prolonged', n: 'Prolonged engagement', c: 'credibility', s: 'prolonged engagement with the participants and setting' },
    { id: 'thick', n: 'Thick description', c: 'transferability', s: 'thick description of the participants and context' },
    { id: 'audit', n: 'Audit trail', c: 'dependability and confirmability', s: 'an audit trail documenting every analytic decision with its date' },
    { id: 'codebook', n: 'Codebook', c: 'dependability', s: 'a codebook with definitions and inclusion and exclusion criteria' },
    { id: 'reflex', n: 'Reflexive journal', c: 'confirmability', s: 'a reflexive journal to track the researcher’s assumptions' },
    { id: 'bracket', n: 'Bracketing', c: 'confirmability', s: 'bracketing of the researcher’s preconceptions' }
  ];

  /* Iskala ng mananaliksik (Santiago & Enriquez, 1976) */
  Q.ISKALA = [
    { id: 'pakikitungo', g: 'Ibang-tao', n: 'Pakikitungo', d: 'civility, transaction in a polite manner' },
    { id: 'pakikisalamuha', g: 'Ibang-tao', n: 'Pakikisalamuha', d: 'interaction, mixing' },
    { id: 'pakikilahok', g: 'Ibang-tao', n: 'Pakikilahok', d: 'joining, participating' },
    { id: 'pakikibagay', g: 'Ibang-tao', n: 'Pakikibagay', d: 'conforming, adjusting' },
    { id: 'pakikisama', g: 'Ibang-tao', n: 'Pakikisama', d: 'getting along' },
    { id: 'pakikipagpalagayang-loob', g: 'Hindi ibang-tao', n: 'Pakikipagpalagayang-loob', d: 'mutual trust, rapport' },
    { id: 'pakikisangkot', g: 'Hindi ibang-tao', n: 'Pakikisangkot', d: 'getting involved' },
    { id: 'pakikiisa', g: 'Hindi ibang-tao', n: 'Pakikiisa', d: 'being one with the participants' }
  ];

  Q.CODE_COLORS = ['#BFDBFE', '#BBF7D0', '#FDE68A', '#DDD6FE', '#A5F3FC', '#FED7AA', '#D9F99D', '#C7D2FE', '#99F6E4', '#E9D5FF', '#FEF08A', '#BAE6FD', '#D1FAE5', '#FFE4C4', '#E0E7FF', '#CCFBF1'];

  /* Guide (Gabay) — sections of plain content. Each item: {t: title, b: [paragraphs or {list:[]}]} */
  Q.GUIDE = [
    { id: 'designs', t: 'Choose a qualitative design', fil: 'Pumili ng disenyo', designs: true },
    { id: 'sampling', t: 'Sampling and saturation', fil: 'Pagpili ng kalahok', items: [
      { t: 'Purposive sampling', b: ['Choose participants because they have the experience or knowledge your study needs. State clear inclusion and exclusion criteria (e.g., “Grade 6 teachers with at least 2 years of experience in a public school in Batangas”).'] },
      { t: 'Common types', b: [{ list: ['Criterion — everyone meets set criteria. Most common in theses.', 'Maximum variation — deliberately include different kinds of people (age, sex, school type) to see the range of experiences.', 'Snowball — participants refer others. Useful for hard-to-reach groups (e.g., solo parents, OFW families).', 'Homogeneous — a small, similar group, often for phenomenology or FGDs.', 'Theoretical — choose the next participant based on the emerging categories (grounded theory).'] }] },
      { t: 'How many participants?', b: ['There is no formula like Cochran’s. Use the typical range for your design (see Designs) and stop when new interviews no longer add new information — saturation.', 'Evidence to cite: in one study, code saturation came at about 9 interviews but full understanding of the codes (meaning saturation) needed 16–24 (Hennink, Kaiser & Marconi, 2017). Guest, Bunce & Johnson (2006) found most themes appeared within the first 12 interviews.'] },
      { t: 'Saturation in practice', b: [{ list: ['Analyze as you collect — do not wait until all interviews are done.', 'Keep a simple table: interview number and the new codes it produced.', 'When 2–3 interviews in a row give no new codes, you have a defensible stopping point. Report this in your methods.'] }] }
    ] },
    { id: 'collect', t: 'Data collection tools', fil: 'Pangangalap ng datos', items: [
      { t: 'Interview guide (semi-structured)', b: ['Template:', { list: ['Opening: introduce yourself, the study, consent, recording permission, confidentiality.', 'Warm-up: an easy question about the participant’s background.', 'Main questions (5–8): open “how” and “what” questions tied to your research questions. Avoid yes/no and leading questions.', 'Probes: “Can you give an example?” “Ano po ang naramdaman ninyo noon?” “What happened next?”', 'Closing: “Is there anything else you want to share?” Thank the participant.'] }] },
      { t: 'Focus group discussion (FGD) protocol', b: [{ list: ['6–10 participants who share key characteristics; 60–90 minutes.', 'One moderator and one note-taker; assign codes (P1, P2…) and a seating chart for the transcript.', 'Ground rules: one person speaks at a time, all views are welcome, what is shared stays in the group.', 'Label every turn in the transcript (Moderator:, P1:, P2:) so QualiAktib can split it.'] }] },
      { t: 'Observation and field notes', b: ['Keep two kinds of notes for every visit:', { list: ['Descriptive: date, time, place, who was there, what happened, what was said — facts only.', 'Reflective: your thoughts, feelings, questions and early interpretations — clearly marked as yours.'] }, 'Add field notes in Data as their own documents (type: Field notes).'] },
      { t: 'Documents and artifacts', b: ['For each document, photo or object, record: what it is, who made it and when, its purpose, its context, and what it shows about your research question. Enter this description as a document in Data and code it like a transcript.'] },
      { t: 'Transcription conventions', b: [{ list: ['Transcribe word for word (verbatim), in the language spoken — keep Taglish as Taglish.', 'Start each turn with a label and a colon: Q1:, Interviewer:, Tanong:, P1:, Moderator:', 'Mark pauses as (pause), laughter as (laughs), unclear words as [unclear].', 'Replace names of people and places with pseudonyms before analysis (use Tools → De-identify).'] }] },
      { t: 'Informed consent checklist', b: [{ list: ['Purpose of the study and what participation involves', 'Voluntary participation; right to withdraw anytime without penalty', 'Recording permission', 'How identity will be protected (pseudonyms, secure storage)', 'Risks, benefits and who to contact', 'Data handling in line with the Data Privacy Act of 2012 (RA 10173)', 'Signature or recorded verbal consent; a copy for the participant'] }] }
    ] },
    { id: 'sp', t: 'Sikolohiyang Pilipino methods', fil: 'Katutubong metodo', items: [
      { t: 'Why use them', b: ['Indigenous methods treat the participant as kapwa — a fellow person, not an object. Filipinos often answer formal interviews politely but guardedly; trust-based methods tend to produce more honest, natural data.'] },
      { t: 'Pakikipagkuwentuhan (storytelling conversation)', b: ['An informal, two-way conversation where researcher and participants share stories on the topic. The researcher also shares, so it feels like ordinary kuwentuhan. Use a topic guide instead of a fixed question list. Record with consent and transcribe as usual.'] },
      { t: 'Ginabayang talakayan (guided discussion)', b: ['A group discussion led by a facilitator, like an FGD but more natural, held in a familiar setting and language. A documenter records the flow, and participants’ consensus or disagreement is noted.'] },
      { t: 'Pagtatanong-tanong (asking around)', b: ['An indigenous method described by Pe-Pua (1989): informal, casual questioning where the participant may also ask the researcher. It is flexible, adapts to the participant’s mood and context, and works best once some trust is present.'] },
      { t: 'Pakikiramdam (shared inner perception)', b: ['Not a data-gathering tool by itself but a researcher stance: sensing the participant’s feelings, comfort and unspoken signals — when to probe, when to stop, when “oo” really means “hindi.”'] },
      { t: 'Iskala ng mananaliksik (levels of interaction)', b: ['Santiago and Enriquez (1976) described levels of researcher–participant relationship. Data are considered more trustworthy at deeper levels. Report the level you reached in your write-up.', { list: ['Ibang-tao (outsider): pakikitungo → pakikisalamuha → pakikilahok → pakikibagay → pakikisama', 'Hindi ibang-tao (one of us): pakikipagpalagayang-loob → pakikisangkot → pakikiisa'] }] },
      { t: 'Interpreting Filipino responses', b: [{ list: ['Politeness markers (po, opo) and hedging (“siguro,” “parang”) can soften real disagreement.', 'Hiya and pakikisama may lead participants to give socially acceptable answers — probe gently and check with pakikiramdam.', 'Indirect answers and stories often carry the real meaning; code the meaning, not just the literal words.', 'Let participants use the language they are most comfortable in. Translate quotes only at write-up, and keep the original beside the translation.'] }] },
      { t: 'Key readings', b: [{ list: ['Enriquez, V. G. (1992). From colonial to liberation psychology.', 'Pe-Pua, R. (1989). Pagtatanong-tanong: A cross-cultural research method.', 'Santiago, C. E., & Enriquez, V. G. (1976). Tungo sa makapilipinong pananaliksik.', 'Pe-Pua, R. (Ed.) (1982). Sikolohiyang Pilipino: Teorya, metodo at gamit.'] }] }
    ] },
    { id: 'analysis', t: 'Analysis methods, step by step', fil: 'Pagsusuri ng datos', items: [
      { t: 'Thematic analysis (Braun & Clarke)', b: ['Six phases. QualiAktib walks you through each in Steps.', { list: ['1. Familiarize yourself with the data', '2. Generate initial codes', '3. Search for (generate) themes', '4. Review themes', '5. Define and name themes', '6. Produce the report'] }, 'Braun and Clarke’s later work (2019, 2021) calls this reflexive thematic analysis and stresses that themes are actively built by the researcher, not “emerging” on their own. Write “themes were developed,” not “themes emerged.”'] },
      { t: 'Colaizzi’s method (descriptive phenomenology)', b: ['Seven steps. QualiAktib walks you through each in Steps.', { list: ['1. Read all participants’ descriptions', '2. Extract significant statements', '3. Formulate meanings', '4. Organize formulated meanings into theme clusters and emergent themes', '5. Write an exhaustive description', '6. Identify the fundamental structure', '7. Validate with participants (member checking)'] }] },
      { t: 'What is a code? What is a theme?', b: [{ list: ['Code — a short label for one idea in an excerpt (e.g., “financial strain,” “support from co-teachers”).', 'Subtheme — a group of closely related codes.', 'Theme — a pattern of shared meaning that answers part of your research question (e.g., “Kapit sa pamilya: family as the anchor of perseverance”).', 'A theme is not a topic or an interview question. “Challenges” is a topic; “Teaching without enough: improvising amid scarcity” is a theme.'] }] },
      { t: 'Good coding habits', b: [{ list: ['Code close to the data first; group later.', 'Write a definition for every code in the Codebook as soon as you create it.', 'One excerpt can carry more than one code.', 'Keep codes in the language that best fits — Filipino codes are fine.', 'Revisit early transcripts after you create new codes.'] }] }
    ] },
    { id: 'trust', t: 'Trustworthiness', fil: 'Katapatan ng pag-aaral', items: [
      { t: 'Lincoln and Guba’s criteria (1985)', b: [{ list: ['Credibility (like internal validity) — are the findings believable? Strategies: member checking, triangulation, peer debriefing, prolonged engagement.', 'Transferability (like external validity) — can readers judge if the findings apply elsewhere? Strategy: thick description of participants and context.', 'Dependability (like reliability) — is the process consistent and traceable? Strategies: audit trail, codebook, inter-coder checks.', 'Confirmability (like objectivity) — are findings grounded in the data, not researcher bias? Strategies: audit trail, reflexive journal, bracketing.'] }] },
      { t: 'What QualiAktib records for you', b: ['Every code, theme, merge, rename and de-identification is logged with its date in the Audit trail. The Codebook keeps definitions. Both export as appendices, giving you evidence for dependability and confirmability.'] }
    ] },
    { id: 'ethics', t: 'Ethics and data privacy', fil: 'Etika at privacy', items: [
      { t: 'Before data collection', b: [{ list: ['Get ethics review approval if your school or agency requires it.', 'Prepare informed consent forms in the participant’s language.', 'For minors: parent/guardian consent plus the child’s own assent.'] }] },
      { t: 'During analysis', b: [{ list: ['Use participant codes (P1, P2…) — never real names.', 'Remove names of people, schools and places with Tools → De-identify.', 'Store transcripts securely; QualiAktib keeps them only on your phone.', 'Keep exported files (Word, CSV) private and delete copies you no longer need.'] }] },
      { t: 'In the write-up', b: [{ list: ['Check that no quote can identify a participant (unique job titles, small barangays, rare events).', 'Report how you protected confidentiality in line with the Data Privacy Act of 2012 (RA 10173).'] }] }
    ] },
    { id: 'write', t: 'Writing qualitative findings', fil: 'Pagsulat ng resulta', items: [
      { t: 'Structure of each theme', b: [{ list: ['Theme name and a 1–2 sentence definition', 'How many participants it came from, and its subthemes', 'Your interpretation — what it means', '2–3 vivid quotes, each introduced and explained', 'A link back to your research question'] }] },
      { t: 'Avoid quote dumping', b: ['A paragraph of quotes with no interpretation is the most common adviser comment. Use the sandwich: introduce → quote → explain. Aim for more of your own words than quoted words.'] },
      { t: 'Quoting Filipino or Taglish data', b: ['Present the original quote, then the English translation in brackets or on the next line. Identify each quote with the participant code, e.g., (P4) or (Kalahok 4).'] },
      { t: 'Discussion', b: ['For each theme, say whether it agrees with, contradicts or extends previous studies, and why. Then give implications for practice, policy or future research.'] }
    ] }
  ];
})();
