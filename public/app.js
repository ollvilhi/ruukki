const newsList = document.getElementById("newsList");
const statusEl = document.getElementById("status");
const refreshButton = document.getElementById("refreshButton");
const template = document.getElementById("newsItemTemplate");

function setStatus(text) {
  statusEl.textContent = text;
}

function renderItems(items) {
  newsList.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "news-item";
    empty.innerHTML = '<div class="pill"></div><article><h2>Uutisia ei loytynyt.</h2></article>';
    newsList.appendChild(empty);
    return;
  }

  items.forEach((item, index) => {
    const fragment = template.content.cloneNode(true);
    const li = fragment.querySelector(".news-item");
    const link = fragment.querySelector("a");
    const summary = fragment.querySelector(".summary");

    li.style.animationDelay = `${Math.min(index * 45, 280)}ms`;
    link.textContent = `[${item.page}] ${item.title}`;
    link.href = item.url;
    summary.textContent = item.summary || "";

    newsList.appendChild(fragment);
  });
}

async function loadNews() {
  refreshButton.disabled = true;
  setStatus("Ladataan news.json...");

  try {
    const cacheBuster = Date.now();
    const response = await fetch(`./news.json?t=${cacheBuster}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();
    renderItems(payload.items || []);

    if (payload.fetchedAt) {
      const timestamp = new Date(payload.fetchedAt).toLocaleString("fi-FI");
      setStatus(`Data paivitetty: ${timestamp}`);
    } else {
      setStatus("Data ladattu");
    }
  } catch (error) {
    setStatus("Lataus epaonnistui");
    newsList.innerHTML = "";

    const fail = document.createElement("li");
    fail.className = "news-item";
    fail.innerHTML = `<div class="pill"></div><article><h2>news.json tiedoston luku epaonnistui</h2><p class="summary">${error.message}</p></article>`;
    newsList.appendChild(fail);
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener("click", loadNews);

loadNews();
