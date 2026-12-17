import { useParams, Link } from "react-router-dom";
import { posts } from "@/data/posts";
import { ArrowLeft } from "lucide-react";

const BlogPost = () => {
  const { slug } = useParams();
  const post = posts.find((p) => p.slug === slug);
  
  if (!post) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-16">
        <p className="text-muted-foreground">Post not found.</p>
        <Link to="/blog" className="text-primary text-sm hover:underline underline-offset-4 mt-4 inline-block">
          ← Back to blog
        </Link>
      </div>
    );
  }

  const renderInline = (text: string) =>
    text
      .replace(/`([^`]+)`/g,  (_m, code) =>
        `<code>${code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</code>`)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 hover:opacity-70">$1</a>');

  const LIST_LINE_RE = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

  type ListLine = { level: number; type: "ul" | "ol"; html: string };

  const renderContent = (content: string) => {
    const lines = content.split("\n");
    const elements: JSX.Element[] = [];
    let inCodeBlock = false;
    let codeLines: string[] = [];
    let currentLang = "";
    let pendingListLines: ListLine[] = [];
    let tableLines: string[] = [];
    let key = 0;
    
    const highlight = (code: string, lang: string) => {
      return code.split("\n").map(line => {
        let l = line.replace(/&/g, "&amp;").replace(/</g, "&lt;");

        if (lang === "python") {
          if (l.trimStart().startsWith("#")) {
            return `<span style="color:#6A9955">${l}</span>`;
          }

          const commentMatch = l.match(/#.*$/);
          let codePart = l;
          let commentPart = "";
          if (commentMatch) {
            codePart = l.slice(0, commentMatch.index);
            commentPart = `<span style="color:#6A9955">${commentMatch[0]}</span>`;
          }

          codePart = codePart.replace(/(b?"[^"]*")/g, '<span style="color:#CE9178">$1</span>');
          codePart = codePart.replace(/\b(def|return|import|from|as|if|else|elif|for|in|while|class|with|pass|break|continue|and|or|not|is|None|True|False|lambda|yield|try|except|finally|raise|print)\b/g, '<span style="color:#569CD6">$1</span>');
          codePart = codePart.replace(/\b(bytes|int|str|float|bool|list|dict|tuple|set)\b/g, '<span style="color:#4EC9B0">$1</span>');
          codePart = codePart.replace(/\b([a-z_][a-z0-9_]*)\s*(?=\()/g, '<span style="color:#DCDCAA">$1</span>');
          codePart = codePart.replace(/\b(\d+)\b/g, '<span style="color:#B5CEA8">$1</span>');

          l = codePart + commentPart;
        }

        if (lang === "c++" || lang === "c") {
          if (l.trimStart().startsWith("//")) {
            return `<span style="color:#6A9955">${l}</span>`;
          }

          const commentMatch = l.match(/\/\/.*$/);
          let codePart = l;
          let commentPart = "";
          if (commentMatch) {
            codePart = l.slice(0, commentMatch.index);
            commentPart = `<span style="color:#6A9955">${commentMatch[0]}</span>`;
          }

          codePart = codePart.replace(/(".*?")/g, '<span style="color:#CE9178">$1</span>');
          codePart = codePart.replace(/\b(int|double|float|char|bool|void|return|new|delete|nullptr|NULL|if|else|for|while|do|class|struct|public|private|protected|const|static|include|using|namespace|cout|cin|endl|continue|break|sizeof|switch|case|default|typedef|enum|unsigned|signed|long|short|goto|union|extern|volatile)\b/g, '<span style="color:#569CD6">$1</span>');
          codePart = codePart.replace(/\b(string|vector|array|auto)\b/g, '<span style="color:#4EC9B0">$1</span>');
          codePart = codePart.replace(/\b([a-z_][a-z0-9_]*)\s*(?=\()/g, '<span style="color:#DCDCAA">$1</span>');
          codePart = codePart.replace(/\b(\d+)\b/g, '<span style="color:#B5CEA8">$1</span>');

          l = codePart + commentPart;
        }

        return l;
      }).join("\n");
    };

    const flush = () => {
      if (codeLines.length > 0) {
        const raw = codeLines.join("\n");
        const isCoded = currentLang === "python" || currentLang === "c++" || currentLang === "c";
        const content = isCoded ? highlight(raw, currentLang) : raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        elements.push(
          <pre key={key++} 
            className={isCoded ? "" : "prose-blog"} 
            style={isCoded 
              ? { background: "#1E1E1E", padding: "1rem", borderRadius: "4px", overflowX: "auto", marginBottom: "1.5rem", marginTop: "1.5rem"} 
              : { marginTop: "1.5rem", marginBottom: "1.5rem" }}>
            <code style={isCoded ? { fontFamily: "monospace", fontSize: "0.875rem", lineHeight: "1.6", color: "#D4D4D4" } : {}}
              dangerouslySetInnerHTML={{ __html: content }} />
          </pre>
        );
        codeLines = [];
        currentLang = "";
      }
    };

    const buildList = (linesRun: ListLine[], start: number, level: number, isRoot = false): [JSX.Element, number] => {
      const type = linesRun[start].type;
      const Tag = type === "ol" ? "ol" : "ul";
      const listClass =
        (type === "ol" ? "prose-blog list-decimal pl-5 space-y-1" : "prose-blog list-disc pl-5 space-y-1") +
        (isRoot ? " mb-4" : "");

      const items: JSX.Element[] = [];
      let i = start;

      while (i < linesRun.length && linesRun[i].level === level && linesRun[i].type === type) {
        const html = linesRun[i].html;
        i++;

        let child: JSX.Element | null = null;
        if (i < linesRun.length && linesRun[i].level > level) {
          const [nested, nextI] = buildList(linesRun, i, linesRun[i].level, false);
          child = nested;
          i = nextI;
        }

        items.push(
          <li key={key++}>
            <span dangerouslySetInnerHTML={{ __html: html }} />
            {child}
          </li>
        );
      }

      return [<Tag key={key++} className={listClass}>{items}</Tag>, i];
    };

    const flushList = () => {
      if (pendingListLines.length > 0) {
        const [rootList] = buildList(pendingListLines, 0, pendingListLines[0].level, true);
        elements.push(rootList);
        pendingListLines = [];
      }
    };

    const flushTable = () => {
      if (tableLines.length < 2) { tableLines=[]; return; }
      const parseRow = (row: string) =>
        row.split("|").map(c=>c.trim()).slice(1,-1);
      const headers = parseRow(tableLines[0]);
      const body = tableLines.slice(2);
      elements.push(
        <table key={key++} className="w-full text-sm border-collapse mb-6 mt-2">
          <thead><tr>
            {headers.map((h,i) => (
              <th key={i} className="border border-border px-4 py-2 text-center font-medium text-muted-foreground bg-muted/40">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {body.map((row, ri) => (
              <tr key={ri}>
                {parseRow(row).map((cell, ci) => (
                  <td key={ci} className="border border-border px-4 py-2 text-center">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
      tableLines = [];
    };
  
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("```")) {
        if (inCodeBlock) {
          flush();
          inCodeBlock = false;
        } else {
          flushList();
          flushTable();
          inCodeBlock = true;
          currentLang = line.slice(3).trim().toLowerCase();
        }
        continue;
      }

      if (inCodeBlock) {
        codeLines.push(line);
        continue;
      }

      if(line.trim().startsWith("|")) {
        flushList();
        tableLines.push(line);
        continue;
      } else if (tableLines.length > 0 ) {
        flushTable();
      }

      const listMatch = line.match(LIST_LINE_RE);

      if (line.startsWith("> ")) {
        flushList();
        elements.push(
          <blockquote key={key++} className="prose-blog border border-muted-foreground rounded-lg px-4 py-3 mt-6 mb-0">
            <p dangerouslySetInnerHTML={{ __html: renderInline(line.slice(2)) }} />
          </blockquote>
        );
      } else if (line.startsWith("## ")) {
        flushList();
        elements.push(<h2 key={key++} className="prose-blog">{line.slice(3)}</h2>);
      } else if (line.startsWith("### ")) {
        flushList();
        elements.push(<h3 key={key++} className="prose-blog">{line.slice(4)}</h3>);
      } else if (listMatch) {
        const [, indent, marker, rest] = listMatch;
        const level = Math.floor(indent.length / 2);
        const type: "ul" | "ol" = /^\d+\.$/.test(marker) ? "ol" : "ul";
        pendingListLines.push({ level, type, html: renderInline(rest) });
      } else if (line.trim() === "") {
        flushList();
        continue;
      } else {
        flushList();
        const isNextLineCode = lines[i + 1]?.startsWith("```");
        const isBoldHeading = /^\*\*[^*]+\*\*$/.test(line.trim());
        elements.push(
          <p className={
            isBoldHeading ? "mb-2 leading-relaxed text-foreground/85" :
            isNextLineCode ? "mb-2 leading-relaxed text-foreground/85" :
            "mb-3 leading-relaxed text-foreground/85"
          }
            dangerouslySetInnerHTML={{ __html: renderInline(line)}} />
        );
      }
    }
    flushList();
    flushTable();
    flush();
    return elements;
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-16">
      <Link
        to="/blog"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
      >
        <ArrowLeft size={14} />
        Back
      </Link>

      <header className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight mb-3">{post.title}</h1>
        <div className="flex items-center gap-3 mb-4">
          <time className="font-mono text-xs text-muted-foreground">{post.date}</time>
          <span className="text-muted-foreground/40">·</span>
          <span className="font-mono text-xs text-muted-foreground">{post.readTime}</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {post.tags.map((tag) => (
            <span key={tag} className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              {tag}
            </span>
          ))}
        </div>
      </header>

      <div className="prose-blog">{renderContent(post.content)}</div>
    </div>
  );
};

export default BlogPost;
