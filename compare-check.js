function normalizeText(value) {
  return (value || '')
    .replace(/\s+/g, ' ')
    .replace(/[\u2013\u2014]/g, '-')
    .trim()
    .toLowerCase();
}

function tokenize(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function similarityScore(a, b) {
  const left = tokenize(a);
  const right = tokenize(b);

  if (!left.length || !right.length) return 0;

  const leftSet = new Set(left);
  const rightSet = new Set(right);
  const overlap = [...leftSet].filter((word) => rightSet.has(word)).length;
  const union = new Set([...leftSet, ...rightSet]).size;

  if (!union) return 0;
  return overlap / union;
}

async function fetchResumeSections() {
  const response = await fetch('./resume.html');
  if (!response.ok) {
    throw new Error('Unable to load resume.html for comparison.');
  }

  const html = await response.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const sections = [...doc.querySelectorAll('main section')]
    .map((section) => {
      const heading = section.querySelector('h3')?.textContent?.trim() || 'Section';
      const body = section.innerText || '';
      return {
        heading,
        text: normalizeText(body)
      };
    })
    .filter((section) => section.text.length > 0);

  return sections;
}

async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = '';

  for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex += 1) {
    const page = await pdf.getPage(pageIndex);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');
    text += ` ${pageText}`;
  }

  return normalizeText(text);
}

function findBestSectionMatch(pdfText, sectionText) {
  const pdfSentences = pdfText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  let bestMatch = { score: 0, sentence: '' };

  for (const sentence of pdfSentences) {
    const score = similarityScore(sectionText, sentence);
    if (score > bestMatch.score) {
      bestMatch = { score, sentence };
    }
  }

  if (bestMatch.score < 0.18) {
    return { score: similarityScore(sectionText, pdfText), sentence: 'No close match found in PDF text.' };
  }

  return bestMatch;
}

function renderResults(results) {
  const resultsContainer = document.getElementById('comparisonResults');
  if (!resultsContainer) return;

  const overallStatus = results.every((result) => result.status === 'Match') ? 'All section checks passed' : 'Review the mismatched sections below';
  resultsContainer.innerHTML = `
    <div class="status-banner ${results.every((result) => result.status === 'Match') ? 'success' : 'warning'}">
      ${overallStatus}
    </div>
    <ul class="result-list">
      ${results
        .map((result) => `
          <li class="result-item ${result.status === 'Match' ? 'match' : 'review'}">
            <div class="result-header">
              <strong>${result.heading}</strong>
              <span>${result.status}</span>
            </div>
            <div class="result-score">Similarity: ${(result.score * 100).toFixed(0)}%</div>
            <div class="result-note">${result.note}</div>
          </li>
        `)
        .join('')}
    </ul>
  `;
}

async function runComparison(pdfText) {
  const sections = await fetchResumeSections();
  const results = sections.map((section) => {
    const match = findBestSectionMatch(pdfText, section.text);
    const isMatch = match.score >= 0.35;

    return {
      heading: section.heading,
      score: match.score,
      status: isMatch ? 'Match' : 'Review',
      note: isMatch
        ? 'This section aligns closely enough with the uploaded PDF text.'
        : `The text in this section does not line up closely with the uploaded PDF. Closest match score: ${(match.score * 100).toFixed(0)}%.`
    };
  });

  renderResults(results);
}

async function loadPdfIntoComparison(file) {
  const status = document.getElementById('status');
  const fileLabel = document.getElementById('fileLabel');

  if (!file) return;

  status.textContent = `Extracting text from ${file.name}...`;
  fileLabel.textContent = file.name;

  try {
    const pdfText = await extractTextFromPdf(file);
    status.textContent = 'Comparing PDF text to resume sections...';
    await runComparison(pdfText);
    status.textContent = 'Comparison complete.';
  } catch (error) {
    status.textContent = 'Unable to read that PDF. Please try another PDF file.';
    console.error(error);
  }
}

async function loadDefaultPdf() {
  const status = document.getElementById('status');
  try {
    const response = await fetch('./resume.pdf');
    if (!response.ok) {
      throw new Error('resume.pdf not found');
    }

    const blob = await response.blob();
    const file = new File([blob], 'resume.pdf', { type: 'application/pdf' });
    document.getElementById('fileLabel').textContent = 'resume.pdf';
    await loadPdfIntoComparison(file);
  } catch (error) {
    status.textContent = 'Upload a PDF to compare it against the resume sections.';
    console.info('No default PDF available for auto comparison.', error);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const fileInput = document.getElementById('pdfFileInput');
  const dropZone = document.getElementById('dropZone');

  if (fileInput) {
    fileInput.addEventListener('change', (event) => {
      const [file] = event.target.files;
      if (file) {
        loadPdfIntoComparison(file);
      }
    });
  }

  if (dropZone) {
    ['dragenter', 'dragover'].forEach((eventName) => {
      dropZone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropZone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
      dropZone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropZone.classList.remove('dragover');
      });
    });

    dropZone.addEventListener('drop', (event) => {
      const [file] = event.dataTransfer.files;
      if (file && file.type === 'application/pdf') {
        loadPdfIntoComparison(file);
      }
    });
  }

  loadDefaultPdf();
});
