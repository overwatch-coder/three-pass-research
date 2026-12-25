const github = "https://github.com/overwatch-coder/three-pass-research";
const chatgpt = "https://chatgpt.com/plugins/plugin_asdk_app_6b1948ab2028819190db9c5405c3e7c8";
const claude = "https://claude.ai/plugins";
const paper = "https://arxiv.org/pdf/1706.03762";
const examplePrompt = "Use the Three-Pass Method on this paper. Start with the Five Cs. In Pass 2, explain the paper in six parts and flag any claims worth testing in Pass 3.";

const walkthrough = [
  {
    title: "Objective",
    question: "What did the authors want to find out?",
    answer: "Could a translation model learn how words relate to one another without processing a sentence one word at a time? The authors wanted to train faster while preserving translation quality.",
    check: "I would time training on matched hardware until each model reaches the same translation score. Table 2 estimates compute cost, which by itself cannot establish elapsed time on identical hardware.",
    source: "the introduction", page: 2,
  },
  {
    title: "Prior work",
    question: "What could earlier models already do?",
    answer: "Recurrent models carried information forward one step at a time. Convolutional models processed nearby words together. Earlier translation systems also used attention to focus on relevant parts of the input.",
    check: "I would keep attention in the recurrent baseline. Removing it would make it hard to tell whether replacing recurrence or adding attention explained a gain.",
    source: "Section 2", page: 2,
  },
  {
    title: "Research gap",
    question: "Where did those approaches fall short?",
    answer: "A recurrent model has to finish one step before starting the next. In a convolutional model, two distant words may need several layers to influence each other. The authors wanted direct connections and parallel training.",
    check: "I would vary sentence length and measure time and memory. Table 1 shows that self-attention compares every pair of positions, so the cost grows quadratically with sequence length.",
    source: "Sections 2 and 4", page: 6,
  },
  {
    title: "Contributions",
    question: "What did the paper add?",
    answer: [
      "The authors introduced the Transformer, an encoder and decoder built around attention.",
      "They developed multi-head attention, which lets the model compare words in several ways at once.",
    ],
    check: "I would test the full model against prior systems, then change only the number of heads at fixed model width. Table 2 addresses the first comparison and Table 3 addresses the second.",
    source: "Section 3", page: 3,
  },
  {
    title: "Methods",
    question: "Why might the approach work?",
    answer: [
      "Self-attention lets each word draw information directly from other words. Positional signals preserve word order.",
      "Multiple heads repeat the comparison in parallel. Each learns its own way to represent the words, so each can pick up a different relationship.",
    ],
    check: "I would remove the position signal, then test sentences where word order changes the meaning. Table 3 compares two ways to encode positions. It leaves the no-position case open.",
    source: "Sections 3.2 and 3.5", page: 4,
  },
  {
    title: "Results",
    question: "What does the evidence support?",
    answer: "The large Transformer scored 28.4 BLEU on the English-to-German test. In a separate development experiment, eight heads scored 25.8 versus 24.9 for one head. BLEU measures overlap with reference translations.",
    check: "I would repeat the runs with different random seeds to check the 0.9-point gain. Table 3 gives no spread across runs, and 32 heads scored 25.4. More heads did not always help.",
    source: "Tables 2 and 3", page: 8,
  },
];

const brand = `<a href="/" class="brand"><img src="/logo.png" alt="" width="34" height="34">Three-Pass Research</a>`;
const actions = `<div class="actions">
  <a class="button primary" href="${chatgpt}"><img src="/icons/openai.svg" width="21" height="21" alt="">Open in ChatGPT</a>
  <a class="button" href="/docs#claude"><img src="/icons/claude.svg" width="21" height="21" alt="">Get for Claude</a>
</div>`;

export function renderPage(title: string, body: string): string {
  const home = title === "Three-Pass Research";
  const pageTitle = home ? "Three-Pass Research | Read a paper in three passes" : title + " | Three-Pass Research";
  const description = home
    ? "Apply S. Keshav’s Three-Pass Method in ChatGPT or Claude. Assess relevance, examine the evidence and reconstruct the work. Use six questions in Passes 2 and 3."
    : title + " for the Three-Pass Research plugin and its academic research tools.";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${pageTitle}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#fbfaf6">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="https://research-mcp.overwatchinc.me/logo.png">
  <link rel="icon" href="/logo.png">
  <link rel="stylesheet" href="/site.css">
  <script src="/site.js" defer></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <div class="wrap bar">
      ${brand}
      <button type="button" class="menu" aria-label="Menu" aria-controls="navigation" aria-expanded="false" hidden><span aria-hidden="true"></span></button>
      <nav id="navigation" aria-label="Main">
        <a href="/#method">Three passes</a>
        <a href="/#walkthrough">Worked example</a>
        <a href="/docs">Docs</a>
        <a class="source" href="${github}" target="_blank" rel="noopener"><img src="/icons/github.svg" width="19" height="19" alt="">GitHub <span aria-hidden="true">↗</span></a>
      </nav>
    </div>
  </header>
  <main id="main" class="${home ? "home" : "article wrap"}">${body}</main>
  <footer><div class="wrap">
    ${brand}
    <nav aria-label="Footer">
      <a href="/docs">Docs</a><a href="/support">Support</a><a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a><a href="/health">Server health</a><a href="${github}" target="_blank" rel="noopener">GitHub</a>
    </nav>
    <small>Product names and logos are trademarks of their respective owners.</small>
  </div></footer>
</body>
</html>`;
}

export const setup = `
  <h2>Start with the Three-Pass Method</h2>
  <p>Ask for <strong>Pass 1</strong> to decide whether a paper is worth reading, <strong>Pass 2</strong> to understand its evidence or <strong>Pass 3</strong> to reconstruct and critique it. Stop at the depth you need.</p>
  <p><strong>ChatGPT</strong> · Open <a href="${chatgpt}">Three-Pass Research</a> and add it to your chat.</p>
  <p id="claude"><strong>Claude</strong> · Search for <strong>Three Pass Research</strong> by <strong>overwatch-coder</strong> in the <a href="${claude}">Claude plugin directory ↗</a>. Choose the plugin with four skills for guided paper reading.</p>
  <p>Attach a PDF or paste the paper into your chat. If you share only an abstract, the plugin flags which details need the full text.</p>
  <blockquote>${examplePrompt}</blockquote>
  <p>For a general explanation, the plugin uses Pass 1 to orient you and Pass 2 to explain the objective, prior work, research gap, contributions, methods and results. Pass 3 revisits those six parts to test assumptions and identify what a replication would require. <a href="/#walkthrough">Read the worked example</a>.</p>
  <p>For developer setup, see the <a href="${github}#readme" target="_blank" rel="noopener">installation guide</a>. The MCP endpoint below provides the five tools. The plugin supplies the reading instructions.</p>`;

// Development-set BLEU scores from Vaswani et al., Table 3 (base and group A).
const scores = [[1, 24.9], [4, 25.5], [8, 25.8], [16, 25.8], [32, 25.4]];
const paperPreview = `
  <div class="illustration" aria-hidden="true">
    <div class="stack">
      <div class="sheet">
        <div class="folio"><span>Reading notes</span><span>Vaswani et al. &nbsp; 2017</span></div>
        <div class="paper-title">Attention Is All You Need</div>
        <div class="rule"></div>
        <b>1 &nbsp; Introduction</b>
        <p>Recurrent models process a sentence one step at a time. <mark>This sequential structure limits parallel training.</mark> Can we connect distant words directly?</p>
        <b>2 &nbsp; Model architecture</b>
        <p>The Transformer uses <mark>multi-head attention</mark> to learn relationships between words in parallel.</p>
        <div class="chart-title">Translation quality (BLEU)</div>
        <div class="plot">
          ${scores.map(([heads, score]) => `<div style="height:${(score - 24) * 50}%"><span>${score}</span><small>${heads}</small></div>`).join("")}
        </div>
        <div class="axis">Number of heads</div>
        <div class="reference">Table 3 &nbsp; · &nbsp; Development set BLEU scores</div>
      </div>
    </div>
    <span class="note gap">Research gap<i></i></span>
    <span class="note method">Method<i></i></span>
    <span class="note results">Results<i></i></span>
  </div>`;

export const homepage = `
  <section class="hero">
    <div class="wrap intro">
      <div class="lead">
        <h1>Read a paper in <br><em>three passes.</em></h1>
        <p>Use S. Keshav’s method in ChatGPT or Claude to decide what’s worth reading, examine the evidence and reconstruct the work. Stop at any pass.</p>
        ${actions}
      </div>
      ${paperPreview}
    </div>
    <div class="wrap indexes">
      <span>Search across</span>
      <strong>OpenAlex</strong><strong>arXiv</strong><strong>Crossref</strong><strong>PubMed</strong><strong>Semantic Scholar</strong>
    </div>
  </section>
  <section id="method" class="passes">
    <div class="wrap">
      <h2>How the <em>three passes</em> work</h2>
      <p>In <a href="https://doi.org/10.1145/1273445.1273458">How to Read a Paper</a>, S. Keshav gives each pass a different purpose. Choose the one that fits your research question.</p>
      <div class="pass-list">
        <article><span>Pass 1 · Triage</span><h3>Is it worth reading?</h3><p>Scan the abstract, headings and conclusions. Check the Five Cs — category, context, correctness, contributions and clarity.</p></article>
        <article><span>Pass 2 · Evidence</span><h3>How strong is the evidence?</h3><p>Use six questions to connect each claim to its method. Read figures and tables, check baselines and explain why the method might work.</p></article>
        <article><span>Pass 3 · Reconstruction</span><h3>Could you reproduce it?</h3><p>Revisit the six questions as you reconstruct the approach. Challenge assumptions and identify details you would need to repeat the work.</p></article>
      </div>
    </div>
  </section>
  <section id="walkthrough" class="walkthrough">
    <div class="wrap">
      <h2>One paper, <em>three passes.</em></h2>
      <p>Follow the method with <a href="${paper}">Attention Is All You Need</a> by Vaswani et al. (2017).</p>
      <div class="triage">
        <h3>Pass 1 · Is this paper relevant?</h3>
        <p>This paper introduces and evaluates a translation model. It builds on earlier attention mechanisms and proposes the Transformer. The architecture diagram makes the design clear. The claim about faster training looks plausible, but needs a fair comparison.</p>
        <p><strong>Decision</strong> · Read on if you’re studying how attention replaces recurrence in translation.</p>
      </div>
      <h3>Passes 2 and 3 · Six questions</h3>
      <p>Three-Pass Research adds six questions to guide the deeper passes. See what the paper reports in Pass 2, then how you could test it in Pass 3.</p>
      <div class="reader">
        ${walkthrough.map((part, index) => `
        <details name="parts" ${index === 0 ? "open" : ""}>
          <summary><span>0${index + 1}</span>${part.title}</summary>
          <div class="analysis">
            <strong class="depth">Pass 2 · Evidence</strong>
            <h4>${part.question}</h4>
            ${Array.isArray(part.answer)
              ? `<ol>${part.answer.map(item => `<li>${item}</li>`).join("")}</ol>`
              : `<p>${part.answer}</p>`}
            <p class="critique"><strong>Pass 3 · Reconstruction</strong>${part.check}</p>
            <a href="${paper}#page=${part.page}">View ${part.source} ↗</a>
          </div>
        </details>`).join("")}
      </div>
    </div>
  </section>
  <section class="try">
    <div class="wrap">
      <div class="prompt">
        <div><h3>Try it with your paper</h3><p id="prompt">${examplePrompt}</p></div>
        <button type="button" class="button" data-copy="prompt" hidden>Copy prompt</button>
      </div>
      <div class="more">
        <h3>Reading more than one paper?</h3>
        <p>Search five scholarly databases, follow citations across papers and keep a record of which studies you included in a PRISMA review. <a href="/docs">Explore the research tools</a>.</p>
      </div>
    </div>
  </section>`;
