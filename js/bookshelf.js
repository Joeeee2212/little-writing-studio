// ============================================================================
// My Author Bookshelf (Published Stories Showcase + Flipbook with Zoomed Pop-Out Art)
// ============================================================================
import { POSTIT_TYPES } from './data.js';
import { getCompanion } from './companions.js';
import { speak, stopSpeaking, playSfx } from './audio.js';

function escapeHtml(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatStoryText(text) {
  let html = escapeHtml(text || '');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<span class="craft-pop">$1</span>');
  html = html.replace(/~([^~]+)~/g, '<span class="craft-wiggly">$1</span>');
  return html;
}

export function openBookReader(book, { saveBooks, addStars, showToast }) {
  const modal = document.getElementById('reader-modal');
  const content = document.getElementById('reader-modal-content');
  let pageIdx = 0;
  let rate = 0.9;

  const renderPage = () => {
    const page = book.pages[pageIdx];
    const pageNotes = (book.postits || []).filter((n) => n.page === pageIdx);
    const popouts = Array.isArray(page.popouts) ? page.popouts : [];
    const buddy = book.companionId ? getCompanion(book.companionId) : null;

    content.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div>
          <span class="mini-chip" style="background:${book.type === 'teaching' ? '#DCFCE7' : '#FFE4E8'};">${book.topicLabel || (book.type === 'teaching' ? 'Teaching Book 📘' : 'Seed Story 🍉')}</span>
          ${buddy ? `<span class="mini-chip" style="margin-left:6px;background:${buddy.bg};">${buddy.emoji} with ${buddy.name}</span>` : ''}
          <h2 style="margin-top:6px;font-size:1.55rem;">${escapeHtml(book.title)}</h2>
          <p style="margin:2px 0 0;font-size:0.9rem;color:#5A6282;">By <strong>${escapeHtml(book.author)}</strong> · ${book.createdAt}</p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;align-items:center;">
          <button class="btn btn-soft btn-sm" id="btn-print-book">🖨️ Print Book</button>
          <button class="icon-close-btn" id="btn-close-reader" aria-label="Close">✕</button>
        </div>
      </div>

      <div class="flip-page">
        <div class="flip-art" id="reader-flip-art" ${page.drawing ? 'style="cursor:zoom-in;" title="Click to enlarge illustration!"' : ''}>
          ${page.drawing
            ? `<img src="${page.drawing}" alt="Page illustration" />`
            : `<div style="font-size:3.2rem;text-align:center;padding:30px;">${page.emojiScene || (book.type === 'teaching' ? '📘 ✨' : '🍉 📖')}</div>`
          }
        </div>
        <div>
          <div style="font-family:var(--font-display);font-weight:700;color:${book.type === 'teaching' ? '#239B71' : '#E04B5B'};margin-bottom:8px;">
            ${escapeHtml(page.heading || `Page ${pageIdx + 1}`)} (${pageIdx + 1} / ${book.pages.length})
          </div>
          <div class="flip-text-display">${formatStoryText(page.text)}</div>

          <!-- Zoomed-in Freehand Pop-Out Words drawn by the young author! -->
          ${popouts.length ? `
            <div class="reader-popout-showcase">
              ${popouts.map((src) => `
                <div class="reader-popout-zoom">
                  <img src="${src}" alt="Zoomed hand-drawn pop-out word" />
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;">
            <button class="btn btn-sky btn-sm" id="btn-reader-speak">🔊 Smooth Voice Read-Aloud</button>
            <button class="btn btn-soft btn-sm" id="btn-reader-slow">🐌 Slow Practice (${rate === 0.72 ? 'ON' : 'OFF'})</button>
            <button class="btn btn-soft btn-sm" id="btn-reader-stop">⏹️ Stop</button>
          </div>
        </div>
      </div>

      <div class="no-print">
        <div style="font-weight:800;font-size:0.9rem;">📝 Mark the Interesting Parts (Post-It Notes!): <span class="zh-inline">给这一页贴一张便利贴！</span></div>
        <div class="postit-bar">
          ${POSTIT_TYPES.map((pt) => `
            <button class="postit-btn" style="background:${pt.color};" data-add-postit="${pt.id}">
              <strong>${pt.symbol}</strong> ${pt.label} <span class="zh-inline">${pt.zh}</span>
            </button>
          `).join('')}
        </div>
        <div class="postit-wall">
          ${pageNotes.length
            ? pageNotes.map((n, idx) => {
                const meta = POSTIT_TYPES.find((p) => p.id === n.type) || POSTIT_TYPES[0];
                return `<div class="postit-note" style="background:${meta.color};">
                  <span><strong>${meta.symbol} ${meta.label}:</strong> ${escapeHtml(n.text)}</span>
                  <button type="button" data-del-note="${idx}" style="border:none;background:none;cursor:pointer;font-weight:800;">✕</button>
                </div>`;
              }).join('')
            : `<span style="font-size:0.84rem;color:#8A92AC;">No Post-Its on this page yet — tap any colored sticky note above!</span>`
          }
        </div>
      </div>

      <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;padding-top:14px;border-top:2px solid #EFE5D1;">
        <button class="btn btn-soft" id="btn-flip-prev" ${pageIdx === 0 ? 'disabled style="opacity:0.45;"' : ''}>⬅️ Previous Page</button>
        <span style="font-family:var(--font-display);font-weight:700;">Page ${pageIdx + 1} of ${book.pages.length}</span>
        <button class="btn btn-primary" id="btn-flip-next" ${pageIdx === book.pages.length - 1 ? 'disabled style="opacity:0.45;"' : ''}>Next Page ➡️</button>
      </div>
    `;

    content.querySelector('#btn-close-reader').addEventListener('click', () => {
      stopSpeaking();
      modal.classList.add('hidden');
    });
    const flipArt = content.querySelector('#reader-flip-art');
    if (flipArt && page.drawing) {
      flipArt.addEventListener('click', () => {
        const zm = document.getElementById('zoom-modal');
        const zc = document.getElementById('zoom-modal-content');
        zc.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3>🔍 ${escapeHtml(page.heading || `Page ${pageIdx + 1}`)}</h3>
            <button class="icon-close-btn" id="btn-close-reader-zoom">✕</button>
          </div>
          <img src="${page.drawing}" alt="Enlarged page illustration" style="width:100%;border-radius:14px;border:2px solid #CDEEDD;" />
        `;
        zc.querySelector('#btn-close-reader-zoom').addEventListener('click', () => zm.classList.add('hidden'));
        zm.classList.remove('hidden');
      });
    }
    content.querySelector('#btn-print-book').addEventListener('click', () => window.print());
    content.querySelector('#btn-reader-speak').addEventListener('click', () => speak(page.text, { rate }));
    content.querySelector('#btn-reader-slow').addEventListener('click', () => {
      rate = rate === 0.72 ? 0.92 : 0.72;
      renderPage();
    });
    content.querySelector('#btn-reader-stop').addEventListener('click', stopSpeaking);

    content.querySelectorAll('[data-add-postit]').forEach((b) => {
      b.addEventListener('click', () => {
        const type = b.dataset.addPostit;
        const meta = POSTIT_TYPES.find((p) => p.id === type);
        const note = window.prompt(`${meta.symbol} ${meta.label} (${meta.zh}): Write your short Post-It note:`);
        if (note && note.trim()) {
          if (!book.postits) book.postits = [];
          book.postits.push({ page: pageIdx, type, text: note.trim() });
          saveBooks();
          playSfx('pop');
          addStars(1, `Added "${meta.label}" Post-It note! 📝⭐`);
          renderPage();
        }
      });
    });

    content.querySelectorAll('[data-del-note]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = pageNotes[Number(b.dataset.delNote)];
        const fullIdx = book.postits.indexOf(target);
        if (fullIdx >= 0) {
          book.postits.splice(fullIdx, 1);
          saveBooks();
          renderPage();
        }
      });
    });

    content.querySelector('#btn-flip-prev').addEventListener('click', () => {
      if (pageIdx > 0) {
        stopSpeaking();
        playSfx('page');
        pageIdx -= 1;
        renderPage();
      }
    });

    content.querySelector('#btn-flip-next').addEventListener('click', () => {
      if (pageIdx < book.pages.length - 1) {
        stopSpeaking();
        playSfx('page');
        pageIdx += 1;
        renderPage();
      }
    });
  };

  modal.classList.remove('hidden');
  renderPage();
}

export function renderBookshelf(container, { books, saveBooks, addStars, showToast, navigate }) {
  const render = () => {
    const myBooks = books.filter((b) => !b.isModel);
    const sampleBooks = books.filter((b) => b.isModel);

    const renderBookCard = (bk) => {
      const idx = books.indexOf(bk);
      const coverImg = bk.pages.find((p) => p.drawing)?.drawing || null;
      const popCount = bk.pages.reduce((sum, p) => sum + ((p.popouts && p.popouts.length) || 0), 0);
      return `
        <div class="book-cover-card">
          <div class="book-spine-top ${bk.type}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="mini-chip">${bk.isModel ? '📖 Story Sample' : '🌟 Published by Me'}</span>
              <span style="font-size:1.45rem;">${bk.type === 'teaching' ? '📘' : '🍉'}</span>
            </div>
            ${coverImg ? `<img src="${coverImg}" alt="Cover sketch" class="book-cover-thumb" />` : ''}
            <h3 style="margin-top:10px;font-size:1.2rem;">${escapeHtml(bk.title)}</h3>
          </div>
          <div class="book-meta">
            <div style="font-size:0.86rem;color:#5A6282;">
              <strong>By ${escapeHtml(bk.author)}</strong><br/>
              ${bk.pages.length} pages${popCount ? ` · 💥 ${popCount} Pop-Out Art` : ''} · ${bk.createdAt}
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-sky btn-sm" style="flex:1;" data-open-bk="${idx}">📖 Read & Share</button>
              ${!bk.isModel ? `<button class="btn btn-soft btn-sm" data-del-bk="${idx}" title="Delete">🗑️</button>` : ''}
            </div>
          </div>
        </div>
      `;
    };

    container.innerHTML = `
      <div class="studio-top">
        <div>
          <h1>📚 My Published Bookshelf</h1>
          <p class="zh-block">我的小作家书架 · 这里收藏着你在游戏里创作并发布的所有英文绘本与科普小书！</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-coral btn-sm" id="btn-shelf-new-seed">🍉 Publish a Seed Story</button>
          <button class="btn btn-primary btn-sm" id="btn-shelf-new-teach">📘 Publish a Teaching Book</button>
        </div>
      </div>

      ${myBooks.length ? `
        <h2 style="margin-bottom:14px;">🌟 My Published Books (${myBooks.length})</h2>
        <div class="books-grid">
          ${myBooks.map(renderBookCard).join('')}
        </div>
      ` : `
        <div class="card" style="text-align:center;padding:34px 20px;margin-bottom:24px;background:linear-gradient(135deg,#FFF8E7,#FFF0F5);">
          <div style="font-size:3.6rem;">📚✨🌱</div>
          <h2 style="margin:8px 0;">Your Author Bookshelf is Ready for Book #1!</h2>
          <p class="zh-block" style="max-width:520px;margin:6px auto 16px;">
            完成任意一个「小故事工坊」或「科普教学书」的创作并点击发布，你的第一本专属绘本就会闪亮登场在这里！
          </p>
          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
            <button class="btn btn-coral" id="btn-empty-seed">🍉 Start My First Seed Story</button>
            <button class="btn btn-primary" id="btn-empty-teach">📘 Start My First Teaching Book</button>
          </div>
        </div>
      `}

      ${sampleBooks.length ? `
        <div style="margin-top:10px;">
          <h3 style="margin-bottom:12px;color:#5A6282;">💡 Inspiration Story Samples <span class="zh-inline">范例故事参考（翻翻看怎么写细节与双子句）</span></h3>
          <div class="books-grid">
            ${sampleBooks.map(renderBookCard).join('')}
          </div>
        </div>
      ` : ''}
    `;

    container.querySelector('#btn-shelf-new-seed').addEventListener('click', () => navigate('narrative'));
    container.querySelector('#btn-shelf-new-teach').addEventListener('click', () => navigate('teaching'));
    const emptySeed = container.querySelector('#btn-empty-seed');
    if (emptySeed) emptySeed.addEventListener('click', () => navigate('narrative'));
    const emptyTeach = container.querySelector('#btn-empty-teach');
    if (emptyTeach) emptyTeach.addEventListener('click', () => navigate('teaching'));

    container.querySelectorAll('[data-open-bk]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('page');
        const bk = books[Number(b.dataset.openBk)];
        openBookReader(bk, { saveBooks, addStars, showToast });
      });
    });

    container.querySelectorAll('[data-del-bk]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.delBk);
        if (window.confirm(`Remove "${books[idx].title}" from your bookshelf?`)) {
          books.splice(idx, 1);
          saveBooks();
          render();
        }
      });
    });
  };

  render();
}
