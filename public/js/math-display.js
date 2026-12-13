(() => {
  const delimiters = /(\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$)/g;

  function escape(value) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function prose(value, keywords) {
    const terms = keywords.map((word) => word.trim()).filter(Boolean)
      .map((word) => word.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'));
    const pattern = terms.length ? new RegExp(terms.join('|'), 'gi') : null;
    const highlight = (part) => {
      if (!pattern) return escape(part);
      let html = '', start = 0;
      for (const match of part.matchAll(pattern)) {
        html += escape(part.slice(start, match.index)) + '<span class="highlighted-keyword">' + escape(match[0]) + '</span>';
        start = match.index + match[0].length;
      }
      return html + escape(part.slice(start));
    };
    let html = '', start = 0;
    for (const match of value.matchAll(/(\*\*([^*\n]+)\*\*|\*([^*\n]+)\*)/g)) {
      const tag = match[2] ? 'strong' : 'em';
      html += highlight(value.slice(start, match.index)) + '<' + tag + '>' + highlight(match[2] ?? match[3]) + '</' + tag + '>';
      start = match.index + match[0].length;
    }
    return (html + highlight(value.slice(start))).replace(/\n/g, '<br>');
  }

  function formula(value, displayMode = false, fallback = value) {
    try {
      return window.katex.renderToString(value, { displayMode, trust: false, throwOnError: true, maxExpand: 50, maxSize: 12 });
    } catch {
      return escape(fallback);
    }
  }

  function format(value, keywords = []) {
    const input = String(value ?? '');
    let html = '', start = 0;
    for (const match of input.matchAll(delimiters)) {
      html += prose(input.slice(start, match.index), keywords);
      html += formula(match[2] ?? match[3] ?? match[4], !match[2], match[0]);
      start = match.index + match[0].length;
    }
    return html + prose(input.slice(start), keywords);
  }

  window.StudyMath = { format, formula };
})();
