/**
 * OrçaPlay - Lógica de Controle da SPA
 * Gerenciamento de Estado, CRUD de Playlists, Sincronização e Exportação
 */

// Estado Global da Aplicação
let playlists = [];
let selectedPlaylistIds = [];
let includePayment = false;

// Inicialização ao carregar a página
document.addEventListener("DOMContentLoaded", () => {
  initDatabase();
  setupEventListeners();
  updateLivePreview();
});

// ----------------------------------------------------
// 1. INICIALIZAÇÃO E ESTADO                           
// ----------------------------------------------------
const CURRENT_VERSION = "v1.7";

function initDatabase() {
  const storedVersion = localStorage.getItem("orcaplay_version");
  const localData = localStorage.getItem("orcaplay_playlists");
  
  if (storedVersion !== CURRENT_VERSION || !localData) {
    // Nova versão detectada ou sem dados: redefine para o banco padrão
    playlists = [...DEFAULT_PLAYLISTS];
    localStorage.setItem("orcaplay_version", CURRENT_VERSION);
    saveToLocalStorage();
  } else {
    try {
      playlists = JSON.parse(localData);
    } catch (e) {
      console.error("Erro ao ler dados do localStorage. Restaurando padrão.", e);
      playlists = [...DEFAULT_PLAYLISTS];
      saveToLocalStorage();
    }
  }

  // Por padrão, inicia com nenhuma playlist selecionada
  selectedPlaylistIds = [];

  // Renderizar interfaces
  renderSelectorPlaylists();
  renderDbPlaylists();
  updateSelectedCount();
}

function saveToLocalStorage() {
  localStorage.setItem("orcaplay_playlists", JSON.stringify(playlists));
}

function togglePaymentDetails(event) {
  includePayment = event.target.checked;
  const paymentSection = document.getElementById("sheetPaymentSection");
  if (includePayment) {
    paymentSection.style.display = "block";
  } else {
    paymentSection.style.display = "none";
  }
}

// ----------------------------------------------------
// 2. CONFIGURAÇÃO DE EVENTOS E FORMATADORES            
// ----------------------------------------------------
function setupEventListeners() {
  // Inputs do Gerador de Orçamento
  const artistInput = document.getElementById("artistName");
  const investmentInput = document.getElementById("totalInvestment");
  const playsInput = document.getElementById("guaranteedPlays");

  artistInput.addEventListener("input", updateLivePreview);

  // Formatação em tempo real para moeda (Investimento)
  investmentInput.addEventListener("input", (e) => {
    let value = e.target.value;
    e.target.value = formatCurrencyInput(value);
    updateLivePreview();
  });

  // Formatação em tempo real para números inteiros (Plays)
  playsInput.addEventListener("input", (e) => {
    let value = e.target.value;
    e.target.value = formatIntegerInput(value);
    updateLivePreview();
  });

  // Modal Followers Formatter
  const modalFollowersInput = document.getElementById("modalPlaylistFollowers");
  modalFollowersInput.addEventListener("input", (e) => {
    e.target.value = formatIntegerInput(e.target.value);
  });
}

// Funções para gerenciamento dinâmico de múltiplos campos de música
function addSongField() {
  const container = document.getElementById("songsListContainer");
  const wrapper = document.createElement("div");
  wrapper.className = "input-wrapper song-input-wrapper";
  wrapper.style.display = "flex";
  wrapper.style.alignItems = "center";
  wrapper.style.gap = "8px";
  wrapper.style.marginTop = "8px";

  wrapper.innerHTML = `
    <div style="position: relative; flex: 1; display: flex; align-items: center;">
      <span class="input-icon" style="position: absolute; left: 14px; color: var(--app-text-muted); display: flex; align-items: center; pointer-events: none;">
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
        </svg>
      </span>
      <input type="text" class="form-input form-input-icon song-name-input" placeholder="Outra música" style="padding-left: 42px;" oninput="updateLivePreview()">
    </div>
    <button type="button" class="btn btn-secondary delete-song-btn" style="width: auto; padding: 12px 14px; background-color: rgba(239, 68, 68, 0.15); border-color: rgba(239, 68, 68, 0.3); color: #ef4444;" onclick="removeSongField(this)">
      &times;
    </button>
  `;
  container.appendChild(wrapper);
  updateLivePreview();
}

function removeSongField(button) {
  const wrapper = button.closest(".song-input-wrapper");
  if (wrapper) {
    wrapper.remove();
    updateLivePreview();
  }
}

// Formata strings de input numérico para moeda brasileira (100000 -> 1.000,00)
function formatCurrencyInput(value) {
  let cleanValue = value.replace(/\D/g, "");
  if (!cleanValue) return "";
  
  let numberValue = (parseInt(cleanValue) / 100).toFixed(2);
  let parts = numberValue.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return parts.join(",");
}

// Formata strings de input numérico para inteiros pontuados (20000 -> 20.000)
function formatIntegerInput(value) {
  let cleanValue = value.replace(/\D/g, "");
  if (!cleanValue) return "";
  return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// ----------------------------------------------------
// 3. ALTERNAR ABAS (TABS)                             
// ----------------------------------------------------
function switchTab(tabId) {
  // Remover classe ativa das abas e painéis
  document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.remove("active"));

  // Adicionar classe ativa na aba selecionada
  const activeBtn = document.querySelector(`.tab-btn[onclick="switchTab('${tabId}')"]`);
  if (activeBtn) activeBtn.classList.add("active");

  const activePanel = document.getElementById(`${tabId}-panel`);
  if (activePanel) activePanel.classList.add("active");
}

// ----------------------------------------------------
// 4. ATUALIZAÇÃO DA VISUALIZAÇÃO AO VIVO (PREVIEW)     
// ----------------------------------------------------
function updateLivePreview() {
  // Capturar valores dos inputs
  const artistName = document.getElementById("artistName").value.trim() || "";
  
  // Coletar músicas dos múltiplos inputs dinâmicos
  const songInputs = document.querySelectorAll(".song-name-input");
  const songs = [];
  songInputs.forEach(input => {
    const val = input.value.trim();
    if (val) songs.push(val);
  });
  const songNameText = songs.join(" / ") || "";
  const songLabelText = songs.length > 1 ? "Músicas:" : "Música:";

  const investment = document.getElementById("totalInvestment").value.trim() || "0,00";
  const plays = document.getElementById("guaranteedPlays").value.trim() || "0";

  // Injetar nos campos correspondentes na folha virtual
  document.getElementById("previewArtistName").innerText = artistName;
  
  const previewSongLabel = document.getElementById("previewSongLabel");
  if (previewSongLabel) previewSongLabel.innerText = songLabelText;
  
  const previewSongName = document.getElementById("previewSongName");
  if (previewSongName) previewSongName.innerText = songNameText;
  
  document.getElementById("previewTotalInvestment").innerText = investment;
  document.getElementById("previewGuaranteedPlays").innerText = plays;
  document.getElementById("footerArtistName").innerText = artistName;

  // Renderizar a tabela de playlists incluídas na folha virtual
  const tbody = document.getElementById("previewTableBody");
  const table = document.getElementById("previewTable");
  const placeholder = document.getElementById("noPlaylistsPlaceholder");
  
  tbody.innerHTML = "";

  const selectedPlaylists = playlists.filter(p => selectedPlaylistIds.includes(p.id));

  if (selectedPlaylists.length === 0) {
    table.style.display = "none";
    placeholder.style.display = "block";
  } else {
    table.style.display = "table";
    placeholder.style.display = "none";

    selectedPlaylists.forEach((playlist, index) => {
      const row = document.createElement("tr");
      
      const numCell = document.createElement("td");
      numCell.className = "sheet-row-number";
      numCell.innerText = index + 1;
      row.appendChild(numCell);

      const nameCell = document.createElement("td");
      nameCell.innerHTML = `${playlist.name} <span class="sheet-playlist-followers">• ${playlist.followers ? formatNumberWithDots(playlist.followers) : '0'} seg.</span>`;
      row.appendChild(nameCell);

      const linkCell = document.createElement("td");
      linkCell.style.textAlign = "right";
      
      const link = document.createElement("a");
      link.href = playlist.url;
      link.target = "_blank";
      link.className = "sheet-playlist-link";
      link.innerText = "Acessar";
      
      linkCell.appendChild(link);
      row.appendChild(linkCell);

      tbody.appendChild(row);
    });
  }
  
  // Lógica de Compactação Dinâmica para garantir que caiba em uma única página A4
  const sheet = document.querySelector(".budget-sheet");
  if (sheet) {
    sheet.classList.remove("compact-pdf", "ultra-compact-pdf");
    
    const playlistsCount = selectedPlaylistIds.length;
    const songsCount = songs.length;
    
    if (playlistsCount > 7 || (playlistsCount > 5 && includePayment)) {
      sheet.classList.add("ultra-compact-pdf");
    } else if (playlistsCount > 4 || (playlistsCount > 2 && includePayment) || songsCount > 2) {
      sheet.classList.add("compact-pdf");
    }
  }
}

function updateSelectedCount() {
  const count = selectedPlaylistIds.length;
  document.getElementById("selectedCountText").innerText = `${count} playlist${count !== 1 ? 's' : ''} selecionada${count !== 1 ? 's' : ''}`;
}

// ----------------------------------------------------
// 5. BANCO DE PLAYLISTS - SELETOR NO ORÇAMENTO        
// ----------------------------------------------------
function renderSelectorPlaylists() {
  const listContainer = document.getElementById("playlistCheckboxList");
  listContainer.innerHTML = "";

  playlists.forEach(playlist => {
    const isChecked = selectedPlaylistIds.includes(playlist.id);
    
    const label = document.createElement("label");
    label.className = `playlist-item-cb ${isChecked ? 'selected' : ''}`;
    label.dataset.id = playlist.id;

    label.innerHTML = `
      <div class="playlist-cb-left">
        <input type="checkbox" value="${playlist.id}" ${isChecked ? 'checked' : ''} onchange="togglePlaylistSelection(event, '${playlist.id}')">
        <span class="playlist-cb-name" title="${playlist.name}">${playlist.name}</span>
      </div>
      <div class="playlist-cb-right">
        <span class="playlist-cb-followers">${playlist.followers ? formatNumberWithDots(playlist.followers) : 'N/A'} seg.</span>
        <a href="${playlist.url}" target="_blank" class="playlist-cb-link" onclick="event.stopPropagation()">
          <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
          </svg>
        </a>
      </div>
    `;
    
    listContainer.appendChild(label);
  });
}

function togglePlaylistSelection(event, id) {
  const checked = event.target.checked;
  const card = document.querySelector(`.playlist-item-cb[data-id="${id}"]`);

  if (checked) {
    if (!selectedPlaylistIds.includes(id)) {
      selectedPlaylistIds.push(id);
    }
    if (card) card.classList.add("selected");
  } else {
    selectedPlaylistIds = selectedPlaylistIds.filter(item => item !== id);
    if (card) card.classList.remove("selected");
  }

  updateSelectedCount();
  updateLivePreview();
}

function filterSelectorPlaylists() {
  const query = document.getElementById("searchSelectorInput").value.toLowerCase().trim();
  const items = document.querySelectorAll("#playlistCheckboxList .playlist-item-cb");

  items.forEach(item => {
    const name = item.querySelector(".playlist-cb-name").innerText.toLowerCase();
    if (name.includes(query)) {
      item.style.display = "flex";
    } else {
      item.style.display = "none";
    }
  });
}

// Helper para pontuar números grandes (Ex: 120000 -> 120.000)
function formatNumberWithDots(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// ----------------------------------------------------
// 6. GERENCIAMENTO COMPLETO DO BANCO DE DADOS (CRUD)  
// ----------------------------------------------------
function renderDbPlaylists() {
  const dbContainer = document.getElementById("dbPlaylistList");
  dbContainer.innerHTML = "";

  if (playlists.length === 0) {
    dbContainer.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--app-text-muted); border: 1px dashed var(--app-card-border); border-radius: 12px;">
        Nenhuma playlist cadastrada no seu banco de dados local.
      </div>
    `;
    return;
  }

  playlists.forEach(playlist => {
    const card = document.createElement("div");
    card.className = "db-playlist-card";
    card.dataset.id = playlist.id;

    card.innerHTML = `
      <div class="db-card-header">
        <h4 class="db-card-title" title="${playlist.name}">${playlist.name}</h4>
        <div class="db-card-actions">
          <button class="db-card-action-btn" onclick="openEditPlaylistModal('${playlist.id}')" title="Editar playlist">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
            </svg>
          </button>
          <button class="db-card-action-btn delete-btn" onclick="deletePlaylist('${playlist.id}')" title="Excluir playlist">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
      <div class="db-card-meta">
        <span>Seguidores: <strong>${playlist.followers ? formatNumberWithDots(playlist.followers) : 'N/A'}</strong></span>
        <a href="${playlist.url}" target="_blank">
          Spotify Link
          <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
          </svg>
        </a>
      </div>
    `;

    dbContainer.appendChild(card);
  });
}

function filterDbPlaylists() {
  const query = document.getElementById("searchDbInput").value.toLowerCase().trim();
  const cards = document.querySelectorAll("#dbPlaylistList .db-playlist-card");

  cards.forEach(card => {
    const title = card.querySelector(".db-card-title").innerText.toLowerCase();
    if (title.includes(query)) {
      card.style.display = "block";
    } else {
      card.style.display = "none";
    }
  });
}

// Modal - Controles
function openAddPlaylistModal() {
  document.getElementById("modalTitle").innerText = "Cadastrar Playlist";
  document.getElementById("modalPlaylistId").value = "";
  document.getElementById("modalPlaylistName").value = "";
  document.getElementById("modalPlaylistUrl").value = "";
  document.getElementById("modalPlaylistFollowers").value = "";
  
  document.getElementById("playlistModal").classList.add("active");
}

function openEditPlaylistModal(id) {
  const playlist = playlists.find(p => p.id === id);
  if (!playlist) return;

  document.getElementById("modalTitle").innerText = "Editar Playlist";
  document.getElementById("modalPlaylistId").value = playlist.id;
  document.getElementById("modalPlaylistName").value = playlist.name;
  document.getElementById("modalPlaylistUrl").value = playlist.url;
  document.getElementById("modalPlaylistFollowers").value = playlist.followers ? formatNumberWithDots(playlist.followers) : "";

  document.getElementById("playlistModal").classList.add("active");
}

function closePlaylistModal() {
  document.getElementById("playlistModal").classList.remove("active");
}

function savePlaylist() {
  const id = document.getElementById("modalPlaylistId").value;
  const name = document.getElementById("modalPlaylistName").value.trim();
  const url = document.getElementById("modalPlaylistUrl").value.trim();
  const followersStr = document.getElementById("modalPlaylistFollowers").value.trim();

  // Validações básicas
  if (!name) {
    alert("Por favor, preencha o Nome da Playlist.");
    return;
  }
  if (!url || !url.startsWith("http")) {
    alert("Por favor, insira um link válido do Spotify (começando com http/https).");
    return;
  }

  // Converter seguidores para inteiro limpo
  const followers = followersStr ? parseInt(followersStr.replace(/\D/g, "")) : 0;

  if (id) {
    // Editando playlist existente
    const index = playlists.findIndex(p => p.id === id);
    if (index !== -1) {
      playlists[index].name = name;
      playlists[index].url = url;
      playlists[index].followers = followers;
    }
  } else {
    // Nova playlist
    const newId = (Date.now() + Math.random().toString(36).substr(2, 5));
    playlists.push({
      id: newId,
      name: name,
      url: url,
      followers: followers
    });
    // Por padrão, novas playlists entram selecionadas no orçamento ativo
    selectedPlaylistIds.push(newId);
  }

  saveToLocalStorage();
  closePlaylistModal();
  
  // Re-renderizar painéis
  renderDbPlaylists();
  renderSelectorPlaylists();
  updateSelectedCount();
  updateLivePreview();
}

function deletePlaylist(id) {
  if (!confirm("Tem certeza que deseja excluir esta playlist do seu banco de dados?")) return;

  playlists = playlists.filter(p => p.id !== id);
  selectedPlaylistIds = selectedPlaylistIds.filter(selId => selId !== id);

  saveToLocalStorage();
  
  renderDbPlaylists();
  renderSelectorPlaylists();
  updateSelectedCount();
  updateLivePreview();
}

// ----------------------------------------------------
// 7. IMPORTAR / EXPORTAR BACKUP JSON                 
// ----------------------------------------------------
function exportDatabase() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(playlists, null, 2));
  const downloadAnchor = document.createElement("a");
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", "orcaplay_playlists_backup.json");
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

function triggerImport() {
  document.getElementById("importFileInput").click();
}

function importDatabase(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importedData = JSON.parse(e.target.result);
      
      // Validação básica do formato importado
      if (Array.isArray(importedData) && importedData.every(item => item.name && item.url)) {
        if (confirm(`Deseja importar ${importedData.length} playlists? Isso irá substituir seu banco atual.`)) {
          playlists = importedData;
          // Garantir que todos os itens tenham IDs
          playlists.forEach((p, idx) => {
            if (!p.id) p.id = (Date.now() + idx).toString();
          });
          
          saveToLocalStorage();
          
          // Resetar seleções
          selectedPlaylistIds = playlists.map(p => p.id);
          
          // Re-render
          renderDbPlaylists();
          renderSelectorPlaylists();
          updateSelectedCount();
          updateLivePreview();
          
          alert("Banco de dados importado com sucesso!");
        }
      } else {
        alert("Formato de arquivo inválido. Certifique-se de que é um backup válido gerado pelo aplicativo.");
      }
    } catch (err) {
      alert("Erro ao ler o arquivo JSON: " + err.message);
    }
  };
  reader.readAsText(file);
  // Resetar input file
  event.target.value = "";
}

// ----------------------------------------------------
// 8. IMPRESSÃO E EXPORTAÇÃO DE ORÇAMENTO               
// ----------------------------------------------------
function generatePdfBudget() {
  const element = document.querySelector(".budget-sheet");
  const artistName = document.getElementById("artistName").value.trim() || "Artista";
  
  // Limpar caracteres inválidos de sistemas de arquivos mantendo a formatação amigável
  const cleanArtist = artistName.replace(/[\/\\:\*\?"<>\|]/g, "_").trim();
  const filename = `Orçamento Campanha ${cleanArtist}.pdf`;

  // Adicionar classe temporária para formatar a folha perfeitamente para html2pdf
  element.classList.add("generating-pdf");

  const opt = {
    margin:       0,
    filename:     filename,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true, logging: false, letterRendering: true },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  // Gerar PDF como data URI (Base64) e encaminhar para salvamento automático local
  html2pdf().set(opt).from(element).output('datauristring').then((base64String) => {
    fetch('/api/save-file', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        filename: filename,
        type: 'pdf',
        content: base64String
      })
    })
    .then(response => response.json())
    .then(res => {
      element.classList.remove("generating-pdf");
      if (res.success) {
        alert(`Orçamento PDF salvo diretamente na pasta:\n/Users/iancapo/Orçamentos Prontos Playlists/\n\nNome do arquivo:\n${filename}`);
      } else {
        console.warn("Salvamento direto falhou, baixando no navegador...", res.error);
        html2pdf().set(opt).from(element).save();
      }
    })
    .catch(err => {
      element.classList.remove("generating-pdf");
      console.warn("Servidor local inativo. Baixando via navegador...", err);
      html2pdf().set(opt).from(element).save();
    });
  }).catch(err => {
    element.classList.remove("generating-pdf");
    console.error("Erro ao gerar PDF:", err);
    alert("Ocorreu um erro ao gerar o PDF. Por favor, tente novamente.");
  });
}

function exportHtmlBudget() {
  const artistName = document.getElementById("artistName").value.trim() || "";
  
  // Coletar músicas dos múltiplos inputs dinâmicos
  const songInputs = document.querySelectorAll(".song-name-input");
  const songs = [];
  songInputs.forEach(input => {
    const val = input.value.trim();
    if (val) songs.push(val);
  });
  const songNameText = songs.join(" / ") || "";
  const songLabelText = songs.length > 1 ? "Músicas:" : "Música:";

  const investment = document.getElementById("totalInvestment").value.trim() || "0,00";
  const plays = document.getElementById("guaranteedPlays").value.trim() || "0";

  const selectedPlaylists = playlists.filter(p => selectedPlaylistIds.includes(p.id));
  
  // Gerar bloco de pagamento opcional
  let paymentHtml = "";
  if (includePayment) {
    paymentHtml = `
      <!-- Dados de Pagamento (Opcional) -->
      <div class="sheet-payment-section">
        <div class="sheet-payment-title">Dados de Pagamento</div>
        <div class="sheet-payment-content">
          <div class="sheet-payment-item"><strong>Condições de Pagamento:</strong> Pagamento via Pix</div>
          <div class="sheet-payment-item" style="margin-top: 4px;"><strong>Chave Pix (CNPJ):</strong> 45.444.256/0001-26</div>
          <div class="sheet-payment-item" style="margin-top: 4px;"><strong>Beneficiário:</strong> Lado de Cá Produções</div>
        </div>
      </div>
    `;
  }
  
  // Gerar linhas da tabela
  let tableRows = "";
  if (selectedPlaylists.length === 0) {
    tableRows = `
      <tr>
        <td colspan="3" style="padding: 40px; text-align: center; color: #9ca3af; font-style: italic; background-color: #f9fafb; border: 1px dashed #d1d5db; border-radius: 8px;">
          Nenhuma playlist selecionada.
        </td>
      </tr>
    `;
  } else {
    selectedPlaylists.forEach((playlist, index) => {
      tableRows += `
        <tr style="background-color: ${index % 2 === 1 ? '#fbfbfb' : '#ffffff'};">
          <td style="padding: 14px 18px; font-size: 14px; border-bottom: 1px solid #e4e4e7; color: #00d95a; font-weight: bold; text-align: center; width: 60px;">${index + 1}</td>
          <td style="padding: 14px 18px; font-size: 14px; border-bottom: 1px solid #e4e4e7; color: #1f2937; font-weight: 500;">
            ${playlist.name} <span style="color: #71717a; font-size: 12px; font-weight: normal; margin-left: 6px;">• ${playlist.followers ? formatNumberWithDots(playlist.followers) : '0'} seg.</span>
          </td>
          <td style="padding: 14px 18px; font-size: 14px; border-bottom: 1px solid #e4e4e7; text-align: right; width: 120px;">
            <a href="${playlist.url}" target="_blank" style="color: #00d95a; text-decoration: none; font-weight: bold;">Acessar</a>
          </td>
        </tr>
      `;
    });
  }

  // Página HTML autocontida
  const standaloneHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Orçamento de Campanha - ${artistName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@300;400;500;600;700&family=Outfit:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    body {
      margin: 0;
      padding: 40px 20px;
      background-color: #0e0e11;
      font-family: 'Inter', Arial, sans-serif;
      display: flex;
      justify-content: center;
      min-height: 100vh;
      box-sizing: border-box;
    }
    .budget-sheet-container {
      width: 100%;
      max-width: 800px;
    }
    .budget-sheet {
      background-color: #ffffff;
      color: #18181b;
      width: 100%;
      min-height: 1000px;
      padding: 45px 50px;
      border-radius: 8px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
      position: relative;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
    }
    .budget-sheet::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 6px;
      background: linear-gradient(90deg, #1db954 0%, #00d95a 100%);
      border-radius: 8px 8px 0 0;
    }
    .sheet-header-card {
      background-color: #1c1c1e;
      border-radius: 12px;
      padding: 35px;
      position: relative;
      overflow: hidden;
      margin-bottom: 40px;
    }
    .sheet-header-card::after {
      content: '';
      position: absolute;
      top: 0;
      right: 0;
      width: 250px;
      height: 250px;
      background: radial-gradient(circle, rgba(29, 185, 84, 0.12) 0%, transparent 70%);
      transform: translate(25%, -25%);
      pointer-events: none;
    }
    /* Sonic Lab Brand minimalist logo */
    .sheet-header-main-brand {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 20px;
    }
    .sonic-brand-logo {
      position: relative;
      width: 32px;
      height: 32px;
      flex-shrink: 0;
    }
    .sonic-diamond-border {
      position: absolute;
      inset: 0;
      transform: rotate(45deg);
      border: 2px solid #00d95a;
      box-sizing: border-box;
    }
    .sonic-diamond-core {
      position: absolute;
      inset: 6px;
      background-color: #00d95a;
      animation: sonic-core-glow 2s ease-in-out infinite;
    }
    @keyframes sonic-core-glow {
      0%, 100% { opacity: 0.5; }
      50% { opacity: 1; }
    }
    .sheet-header-title {
      color: #ffffff;
      font-size: 32px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin: 0;
      line-height: 1;
    }
    .sheet-header-subtitle {
      color: #00d95a;
      font-size: 13px;
      font-weight: bold;
    }
    .sheet-header-subtitle span {
      color: #71717a;
      margin: 0 6px;
    }
    .sheet-client-section {
      margin-bottom: 35px;
      padding-left: 5px;
    }
    .sheet-artist-name {
      color: #00d95a;
      font-size: 38px;
      font-weight: 800;
      margin: 0 0 8px 0;
    }
    .sheet-music-name {
      color: #4b5563;
      font-size: 18px;
      font-weight: bold;
    }
    .sheet-summary-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 40px;
    }
    .sheet-summary-card {
      background-color: #1c1c1e;
      border-radius: 12px;
      padding: 24px;
      position: relative;
    }
    .sheet-summary-card::before {
      content: '';
      position: absolute;
      left: 0;
      top: 15px;
      bottom: 15px;
      width: 4px;
      border-radius: 0 4px 4px 0;
    }
    .sheet-summary-card.cost-card::before {
      background-color: #00d95a;
    }
    .sheet-summary-card.plays-card::before {
      background-color: #4b5563;
    }
    .sheet-summary-label {
      color: #9ca3af;
      font-size: 10px;
      font-weight: bold;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 14px;
      padding-left: 4px;
    }
    .sheet-summary-value {
      color: #ffffff;
      font-size: 32px;
      font-weight: 800;
      margin-bottom: 6px;
      padding-left: 4px;
    }
    .sheet-summary-desc {
      color: #6b7280;
      font-size: 11px;
      padding-left: 4px;
    }
    .sheet-playlists-section {
      margin-bottom: 45px;
    }
    .sheet-section-title {
      font-size: 20px;
      font-weight: 800;
      margin: 0 0 20px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .sheet-section-title::before {
      content: '';
      width: 4px;
      height: 20px;
      background-color: #00d95a;
      border-radius: 2px;
      display: inline-block;
    }
    .sheet-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      border-radius: 6px;
      overflow: hidden;
    }
    .sheet-table th {
      background-color: #111112;
      color: #ffffff;
      text-align: left;
      font-size: 12px;
      font-weight: bold;
      padding: 14px 18px;
    }
    .sheet-table th:first-child {
      width: 60px;
      text-align: center;
    }
    .sheet-table th:last-child {
      text-align: right;
      width: 120px;
    }
    .sheet-table td {
      padding: 14px 18px;
      font-size: 14px;
      border-bottom: 1px solid #e4e4e7;
      color: #1f2937;
      font-weight: 500;
    }
    .sheet-table tr:last-child td {
      border-bottom: none;
    }
    /* Selo de Pioneirismo */
    .sheet-pioneer-badge {
      display: flex;
      align-items: center;
      gap: 12px;
      background-color: rgba(29, 185, 84, 0.03);
      border: 1px solid rgba(29, 185, 84, 0.12);
      padding: 12px 16px;
      border-radius: 8px;
      margin-bottom: 24px;
    }
    .sheet-pioneer-icon {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sheet-pioneer-text {
      font-size: 13px;
      line-height: 1.5;
      color: #4b5563;
      font-weight: 500;
    }
    .sheet-notes-section {
      margin-bottom: 40px;
      background-color: #f9fafb;
      border-left: 3px solid #00d95a;
      padding: 16px;
      border-radius: 0 8px 8px 0;
      text-align: left;
    }
    .sheet-notes-item {
      font-size: 13px;
      color: #4b5563;
      line-height: 1.5;
    }
    .sheet-notes-item strong {
      color: #1f2937;
    }
    .sheet-payment-section {
      margin-bottom: 40px;
      background-color: #f9fafb;
      border-left: 3px solid #3b82f6;
      padding: 16px;
      border-radius: 0 8px 8px 0;
      text-align: left;
    }
    .sheet-payment-title {
      font-size: 13px;
      font-weight: bold;
      color: #1f2937;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .sheet-payment-content {
      display: grid;
      grid-template-columns: 1fr;
      gap: 4px;
    }
    .sheet-payment-item {
      font-size: 13px;
      color: #4b5563;
      line-height: 1.5;
    }
    .sheet-payment-item strong {
      color: #1f2937;
    }
    .sheet-divider {
      height: 1px;
      background-color: #e5e7eb;
      margin-top: auto;
      margin-bottom: 24px;
    }
    .sheet-footer {
      text-align: center;
      color: #9ca3af;
      font-size: 11px;
    }
    .actions-bar {
      max-width: 800px;
      margin: 0 auto 20px auto;
      display: flex;
      justify-content: flex-end;
    }
    .btn-print {
      background-color: #1db954;
      color: #000;
      border: none;
      padding: 10px 20px;
      font-size: 14px;
      font-weight: bold;
      border-radius: 20px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 12px rgba(29, 185, 84, 0.3);
      transition: all 0.2s ease;
    }
    .btn-print:hover {
      background-color: #1ed760;
      transform: translateY(-1px);
    }
    
    @media print {
      body {
        background-color: #ffffff !important;
        padding: 0 !important;
      }
      .actions-bar {
        display: none !important;
      }
      .budget-sheet {
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
      }
      .budget-sheet::before {
        border-top: 6px solid #1db954 !important;
        height: 0 !important;
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
      }
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .sheet-pioneer-badge {
        background-color: rgba(29, 185, 84, 0.04) !important;
        border: 1px solid rgba(29, 185, 84, 0.15) !important;
        padding: 10px 14px !important;
        margin-bottom: 15px !important;
      }
      .sheet-pioneer-text {
        font-size: 11px !important;
        color: #4b5563 !important;
      }
      .sheet-notes-section {
        background-color: #f9fafb !important;
        border-left: 3px solid #00d95a !important;
      }
      .sheet-payment-section {
        background-color: #f9fafb !important;
        border-left: 3px solid #3b82f6 !important;
        padding: 12px 16px !important;
        margin-bottom: 20px !important;
      }
      .sheet-payment-item {
        font-size: 12px !important;
        line-height: 1.4 !important;
      }
    }
    @media (max-width: 600px) {
      body {
        padding: 20px 10px;
      }
      .sheet-summary-grid {
        grid-template-columns: 1fr;
      }
      .budget-sheet {
        padding: 25px 20px;
      }
      .sheet-header-title {
        font-size: 24px;
      }
      .sheet-artist-name {
        font-size: 28px;
      }
    }
  </style>
</head>
<body>
  <div class="budget-sheet-container">
    <div class="actions-bar">
      <button class="btn-print" onclick="window.print()">
        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" style="vertical-align: middle;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6.72 13.82l-.24 2.18A2 2 0 008.46 18h7.08a2 2 0 001.98-2l-.24-2.18m-10.56 0h10.56L18 8.25H6L4.72 13.82zM6.72 13.82L5.25 5.25h13.5l-1.47 8.57M9 5.25V3h6v2.25M9 8.25h6" />
        </svg>
        Imprimir Orçamento
      </button>
    </div>
    
    <article class="budget-sheet">
      <div class="sheet-header-card">
        <div class="sheet-header-main-brand">
          <div class="sonic-brand-logo">
            <div class="sonic-diamond-border"></div>
            <div class="sonic-diamond-core"></div>
          </div>
          <h2 class="sheet-header-title">Orçamento de Campanha</h2>
        </div>
        <div class="sheet-header-subtitle">Distribuição em Playlists <span>•</span> Spotify</div>
      </div>

      <div class="sheet-client-section">
        <h1 class="sheet-artist-name">${artistName}</h1>
        <div class="sheet-music-name">${songLabelText} ${songNameText}</div>
      </div>

      <div class="sheet-summary-grid">
        <div class="sheet-summary-card cost-card">
          <div class="sheet-summary-label">Investimento Total</div>
          <div class="sheet-summary-value">R$ ${investment}</div>
          <div class="sheet-summary-desc">Valor da campanha</div>
        </div>

        <div class="sheet-summary-card plays-card">
          <div class="sheet-summary-label">Plays Contratados</div>
          <div class="sheet-summary-value">${plays}</div>
          <div class="sheet-summary-desc">Total garantido</div>
        </div>
      </div>

      <div class="sheet-playlists-section">
        <h3 class="sheet-section-title">Playlists Incluídas</h3>
        <table class="sheet-table">
          <thead>
            <tr style="background-color: #111112; color: #ffffff;">
              <th style="padding: 14px 18px; font-size: 12px; font-weight: bold; text-align: center; width: 60px;">#</th>
              <th style="padding: 14px 18px; font-size: 12px; font-weight: bold; text-align: left;">Playlist</th>
              <th style="padding: 14px 18px; font-size: 12px; font-weight: bold; text-align: right; width: 120px;">Link</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>

      <!-- Selo de Pioneirismo -->
      <div class="sheet-pioneer-badge">
        <div class="sheet-pioneer-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d95a" stroke-width="2.5" style="vertical-align: middle;">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
          </svg>
        </div>
        <div class="sheet-pioneer-text">
          Pioneiros em campanhas de playlists no Brasil desde 2018. Curadoria 100% orgânica.
        </div>
      </div>

      <!-- Informações Adicionais / Condições -->
      <div class="sheet-notes-section">
        <div class="sheet-notes-item">
          <strong>Prazo de Execução:</strong> 30 dias corridos.
        </div>
        <div class="sheet-notes-item" style="margin-top: 8px;">
          <strong>Renovação:</strong> Após o término dos 30 dias, falaremos sobre a possibilidade da renovação do plano para o próximo período.
        </div>
      </div>

      \${paymentHtml}

      <div class="sheet-divider"></div>
      <footer class="sheet-footer">
        Orçamento gerado para ${artistName} • Campanha de distribuição em playlists Spotify
      </footer>
    </article>
  </div>
</body>
</html>`;

  // Nome amigável do arquivo
  const cleanArtist = artistName.replace(/[\/\\:\*\?"<>\|]/g, "_").trim();
  const filename = `Orçamento Campanha ${cleanArtist}.html`;

  // Função auxiliar para download via navegador como fallback
  function triggerBrowserHtmlDownload() {
    const blob = new Blob([standaloneHtml], { type: "text/html;charset=utf-8" });
    const downloadUrl = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", downloadUrl);
    downloadAnchor.setAttribute("download", filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(downloadUrl);
  }

  // Enviar para o servidor local salvar direto na pasta Orçamentos Prontos Playlists
  fetch('/api/save-file', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      filename: filename,
      type: 'html',
      content: standaloneHtml
    })
  })
  .then(response => response.json())
  .then(res => {
    if (res.success) {
      alert(`Orçamento HTML salvo diretamente na pasta:\n/Users/iancapo/Orçamentos Prontos Playlists/\n\nNome do arquivo:\n${filename}`);
    } else {
      console.warn("Salvamento automático falhou, baixando no navegador...", res.error);
      triggerBrowserHtmlDownload();
    }
  })
  .catch(err => {
    console.warn("Servidor local inativo. Baixando via navegador...", err);
    triggerBrowserHtmlDownload();
  });
}
